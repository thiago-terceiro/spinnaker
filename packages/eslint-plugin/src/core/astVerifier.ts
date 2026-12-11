import { parse } from '@babel/parser';
import {
  isTailwindUtilityClass,
  mapTailwindClassList,
  suggestColorTokenForCss,
  suggestSpacingTokenForCss,
} from './tokenSuggestions.js';

export type HardSteerRuleId =
  | 'spinnaker/no-raw-dom-primitives'
  | 'spinnaker/no-hardcoded-style-values'
  | 'spinnaker/no-bare-financial-number'
  | 'spinnaker/syntax-error';

export interface VerificationDiagnostic {
  ruleId: HardSteerRuleId;
  severity: 'error';
  message: string;
  suggestion: string;
  line: number;
  column: number;
}

export interface SnippetVerificationResult {
  passed: boolean;
  durationMs: number;
  diagnostics: VerificationDiagnostic[];
  autofixedCode: string;
}

interface TextEdit {
  start: number;
  end: number;
  replacement: string;
}

const RAW_DOM_TAGS = new Set(['div', 'span', 'button']);
const MONETARY_PROP_NAMES = new Set(['amount', 'value', 'price', 'fee', 'total', 'balance', 'tax']);
const RATE_PROP_NAMES = new Set(['delta', 'rate', 'bps']);

const HEX_COLOR_REGEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const RGB_COLOR_REGEX = /^rgba?\(/i;
const PX_LITERAL_REGEX = /^\d+(?:\.\d+)?px$/i;
const DECIMAL_MONEY_TEXT_REGEX = /^\s*([€$£])?\s*(\d{1,3}(?:,\d{3})*|\d+)\.(\d{2})\s*$/;

interface AstNode {
  type: string;
  start?: number | null;
  end?: number | null;
  loc?: { start: { line: number; column: number } } | null;
  [key: string]: unknown;
}

function walkAst(node: unknown, visit: (node: AstNode) => void): void {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) {
      walkAst(item, visit);
    }
    return;
  }
  const astNode = node as AstNode;
  if (typeof astNode.type === 'string') {
    visit(astNode);
  }
  for (const [key, value] of Object.entries(astNode)) {
    if (key === 'loc' || key === 'tokens' || key === 'comments' || key === 'errors') continue;
    if (value && typeof value === 'object') {
      walkAst(value, visit);
    }
  }
}

function getJsxTagName(nameNode: AstNode | undefined): string | null {
  if (!nameNode) return null;
  if (nameNode.type === 'JSXIdentifier' && typeof nameNode.name === 'string') {
    return nameNode.name;
  }
  return null;
}

function getStringLiteralValue(node: AstNode | undefined): string | null {
  if (!node) return null;
  if (node.type === 'StringLiteral' && typeof node.value === 'string') {
    return node.value;
  }
  if (node.type === 'JSXExpressionContainer') {
    const expr = node.expression as AstNode | undefined;
    if (expr?.type === 'StringLiteral' && typeof expr.value === 'string') {
      return expr.value;
    }
  }
  return null;
}

function getNumericLiteralValue(node: AstNode | undefined): number | null {
  if (!node) return null;
  if (node.type === 'JSXExpressionContainer') {
    const expr = node.expression as AstNode | undefined;
    if (expr?.type === 'NumericLiteral' && typeof expr.value === 'number') {
      return expr.value;
    }
    if (
      expr?.type === 'UnaryExpression' &&
      expr.operator === '-' &&
      (expr.argument as AstNode | undefined)?.type === 'NumericLiteral'
    ) {
      return -((expr.argument as AstNode).value as number);
    }
  }
  return null;
}

function currencyFromSymbol(symbol: string | undefined): 'EUR' | 'GBP' | 'USD' {
  if (symbol === '£') return 'GBP';
  if (symbol === '$') return 'USD';
  return 'EUR';
}

function applyEdits(source: string, edits: TextEdit[]): string {
  const sorted = [...edits].sort((a, b) => b.start - a.start);
  let output = source;
  let lastStart = output.length + 1;
  for (const edit of sorted) {
    if (edit.end > lastStart) continue;
    output = output.slice(0, edit.start) + edit.replacement + output.slice(edit.end);
    lastStart = edit.start;
  }
  return output;
}

function inspectAndCollectEdits(code: string): {
  diagnostics: VerificationDiagnostic[];
  edits: TextEdit[];
} {
  const ast = parse(code, {
    sourceType: 'module',
    plugins: ['jsx', 'typescript'],
    errorRecovery: false,
  });

  const diagnostics: VerificationDiagnostic[] = [];
  const edits: TextEdit[] = [];

  walkAst(ast, (node) => {
    if (node.type !== 'JSXElement') return;

    const opening = node.openingElement as AstNode;
    const closing = node.closingElement as AstNode | null;
    const tagName = getJsxTagName(opening.name as AstNode | undefined);
    const attributes = (opening.attributes as AstNode[]) ?? [];
    const children = (node.children as AstNode[]) ?? [];

    let styleColorToken: string | null = null;
    let stylePaddingToken: string | null = null;
    let styleBgToken: string | null = null;
    let tailwindMapped: ReturnType<typeof mapTailwindClassList> | null = null;

    // 1. Inspect attributes for hardcoded style values & bare financial numbers
    for (const attr of attributes) {
      if (attr.type !== 'JSXAttribute') continue;
      const attrNameNode = attr.name as AstNode;
      const attrName = typeof attrNameNode.name === 'string' ? attrNameNode.name : '';
      const attrLoc = attr.loc?.start ?? { line: 1, column: 0 };

      if (attrName === 'className') {
        const clsValue = getStringLiteralValue(attr.value as AstNode | undefined);
        if (clsValue) {
          const tokens = clsValue.split(/\s+/).filter(Boolean);
          const tailwindHits = tokens.filter(isTailwindUtilityClass);
          if (tailwindHits.length > 0) {
            tailwindMapped = mapTailwindClassList(clsValue);
            const suggestions: string[] = [];
            if (tailwindMapped.padding) suggestions.push(`padding="${tailwindMapped.padding}"`);
            if (tailwindMapped.paddingX) suggestions.push(`paddingX="${tailwindMapped.paddingX}"`);
            if (tailwindMapped.paddingY) suggestions.push(`paddingY="${tailwindMapped.paddingY}"`);
            if (tailwindMapped.gap) suggestions.push(`gap="${tailwindMapped.gap}"`);
            if (tailwindMapped.backgroundColor) {
              suggestions.push(`backgroundColor="${tailwindMapped.backgroundColor}"`);
            }
            if (tailwindMapped.radius) suggestions.push(`radius="${tailwindMapped.radius}"`);
            if (tailwindMapped.keyline) suggestions.push(`keyline="${tailwindMapped.keyline}"`);
            if (suggestions.length === 0) suggestions.push('padding="space.200"');

            diagnostics.push({
              ruleId: 'spinnaker/no-hardcoded-style-values',
              severity: 'error',
              message: `Disallowed Tailwind utility classes "${tailwindHits.join(' ')}" in className.`,
              suggestion: `Replace with semantic @spinnaker/tokens props: ${suggestions.join(' ')}`,
              line: attrLoc.line,
              column: attrLoc.column + 1,
            });

            if (typeof attr.start === 'number' && typeof attr.end === 'number') {
              edits.push({
                start: attr.start,
                end: attr.end,
                replacement: suggestions.join(' '),
              });
            }
          }
        }
      }

      if (attrName === 'style') {
        const valueNode = attr.value as AstNode | undefined;
        const expr =
          valueNode?.type === 'JSXExpressionContainer'
            ? (valueNode.expression as AstNode | undefined)
            : undefined;
        if (expr?.type === 'ObjectExpression') {
          const props = (expr.properties as AstNode[]) ?? [];
          const replacements: string[] = [];
          let hasViolation = false;

          for (const prop of props) {
            if (prop.type !== 'ObjectProperty') continue;
            const keyNode = prop.key as AstNode;
            const keyName =
              typeof keyNode.name === 'string'
                ? keyNode.name
                : typeof keyNode.value === 'string'
                  ? keyNode.value
                  : '';
            const valNode = prop.value as AstNode;
            const strVal =
              valNode.type === 'StringLiteral' && typeof valNode.value === 'string'
                ? valNode.value
                : null;
            const numVal =
              valNode.type === 'NumericLiteral' && typeof valNode.value === 'number'
                ? valNode.value
                : null;

            if (strVal && (HEX_COLOR_REGEX.test(strVal) || RGB_COLOR_REGEX.test(strVal))) {
              hasViolation = true;
              const roleHint = keyName.toLowerCase().includes('background')
                ? 'surface'
                : keyName.toLowerCase().includes('border')
                  ? 'border'
                  : 'text';
              const suggestion = suggestColorTokenForCss(strVal, roleHint);
              if (roleHint === 'text') {
                styleColorToken = suggestion.token;
              } else if (roleHint === 'surface') {
                styleBgToken = suggestion.token;
                replacements.push(`backgroundColor="${suggestion.token}"`);
              }
              diagnostics.push({
                ruleId: 'spinnaker/no-hardcoded-style-values',
                severity: 'error',
                message: `Hardcoded color "${strVal}" in inline style.${keyName}.`,
                suggestion: `Use semantic token "${suggestion.token}" (${suggestion.hex}) from @spinnaker/tokens.`,
                line: prop.loc?.start.line ?? attrLoc.line,
                column: (prop.loc?.start.column ?? attrLoc.column) + 1,
              });
            } else if (
              (strVal && PX_LITERAL_REGEX.test(strVal)) ||
              (numVal !== null && /padding|gap|margin|radius/i.test(keyName))
            ) {
              hasViolation = true;
              const rawInput = strVal ?? numVal ?? 8;
              const token = suggestSpacingTokenForCss(rawInput);
              if (keyName === 'padding') {
                stylePaddingToken = token;
                replacements.push(`padding="${token}"`);
              } else if (keyName === 'gap') {
                replacements.push(`gap="${token}"`);
              }
              diagnostics.push({
                ruleId: 'spinnaker/no-hardcoded-style-values',
                severity: 'error',
                message: `Hardcoded pixel metric "${String(rawInput)}" in inline style.${keyName}.`,
                suggestion: `Use spacing token "${token}" from @spinnaker/tokens.`,
                line: prop.loc?.start.line ?? attrLoc.line,
                column: (prop.loc?.start.column ?? attrLoc.column) + 1,
              });
            }
          }

          if (hasViolation && typeof attr.start === 'number' && typeof attr.end === 'number') {
            if (!stylePaddingToken && tagName === 'div' && replacements.length === 0) {
              replacements.push('padding="space.200"');
            }
            edits.push({
              start: attr.start,
              end: attr.end,
              replacement: replacements.join(' '),
            });
          }
        }
      }

      if (MONETARY_PROP_NAMES.has(attrName) || RATE_PROP_NAMES.has(attrName)) {
        const numericVal = getNumericLiteralValue(attr.value as AstNode | undefined);
        if (numericVal !== null) {
          const isRate = RATE_PROP_NAMES.has(attrName);
          const replacementExpr = isRate
            ? `{basisPoints(${Math.round(numericVal * 100)})}`
            : `{currencyAmount(${Math.round(numericVal * 100)}, 'EUR')}`;
          diagnostics.push({
            ruleId: 'spinnaker/no-bare-financial-number',
            severity: 'error',
            message: `Bare JS number "${numericVal}" passed to financial prop "${attrName}".`,
            suggestion: `Replace with ${replacementExpr} to guarantee integer minor-unit precision.`,
            line: attrLoc.line,
            column: attrLoc.column + 1,
          });
          if (
            attr.value &&
            typeof (attr.value as AstNode).start === 'number' &&
            typeof (attr.value as AstNode).end === 'number'
          ) {
            edits.push({
              start: (attr.value as AstNode).start as number,
              end: (attr.value as AstNode).end as number,
              replacement: replacementExpr,
            });
          }
        }
      }
    }

    // 2. Inspect text children for bare decimal monetary values
    let wrappedBareFinancialChild = false;
    for (const child of children) {
      if (child.type !== 'JSXText') continue;
      const rawText = typeof child.value === 'string' ? child.value : '';
      const match = DECIMAL_MONEY_TEXT_REGEX.exec(rawText);
      if (!match) continue;

      const currency = currencyFromSymbol(match[1]);
      const majorStr = (match[2] ?? '0').replaceAll(',', '');
      const minorStr = match[3] ?? '00';
      const minorUnits = Number.parseInt(majorStr, 10) * 100 + Number.parseInt(minorStr, 10);
      const formattedCall = `{formatCurrency(currencyAmount(${minorUnits}, '${currency}'))}`;
      const textColor = styleColorToken ?? tailwindMapped?.textColor ?? 'text.primary';

      diagnostics.push({
        ruleId: 'spinnaker/no-bare-financial-number',
        severity: 'error',
        message: `Bare decimal financial literal "${rawText.trim()}" rendered directly in JSX.`,
        suggestion: `Wrap with ${formattedCall} inside <Text color="${textColor}">.`,
        line: child.loc?.start.line ?? opening.loc?.start.line ?? 1,
        column: (child.loc?.start.column ?? 0) + 1,
      });

      if (typeof child.start === 'number' && typeof child.end === 'number') {
        const needsTextWrap = tagName !== 'Text';
        const replacement = needsTextWrap
          ? `<Text color="${textColor}">${formattedCall}</Text>`
          : formattedCall;
        wrappedBareFinancialChild = needsTextWrap;
        edits.push({
          start: child.start,
          end: child.end,
          replacement,
        });
      }
    }

    // 3. Raw DOM primitive check (<div>, <span>, <button>)
    if (tagName && RAW_DOM_TAGS.has(tagName)) {
      const targetTag =
        tagName === 'button'
          ? 'Button'
          : tagName === 'span'
            ? tailwindMapped?.isFlexRow
              ? 'Inline'
              : 'Text'
            : tailwindMapped?.isFlexCol
              ? 'Stack'
              : tailwindMapped?.isFlexRow
                ? 'Inline'
                : 'Box';

      diagnostics.push({
        ruleId: 'spinnaker/no-raw-dom-primitives',
        severity: 'error',
        message: `Raw HTML element <${tagName}> is disallowed in product views.`,
        suggestion: `Replace <${tagName}> with <${targetTag}> from @spinnaker/ui.`,
        line: opening.loc?.start.line ?? 1,
        column: (opening.loc?.start.column ?? 0) + 1,
      });

      const openingName = opening.name as AstNode;
      if (typeof openingName.start === 'number' && typeof openingName.end === 'number') {
        const extraProps =
          targetTag === 'Text'
            ? ` as="span"${styleColorToken ? ` color="${styleColorToken}"` : ''}`
            : targetTag === 'Box' &&
                !stylePaddingToken &&
                !styleBgToken &&
                wrappedBareFinancialChild
              ? ''
              : '';
        edits.push({
          start: openingName.start,
          end: openingName.end,
          replacement: `${targetTag}${extraProps}`,
        });
      }

      if (closing) {
        const closingName = closing.name as AstNode;
        if (typeof closingName.start === 'number' && typeof closingName.end === 'number') {
          edits.push({
            start: closingName.start,
            end: closingName.end,
            replacement: targetTag,
          });
        }
      }
    }
  });

  return { diagnostics, edits };
}

/**
 * Browser-safe AST hard-steer verifier & deterministic autofixer.
 * Runs up to 2 passes so compound fixes normalize cleanly and measures wall-clock duration.
 */
export function verifyUiSnippet(code: string): SnippetVerificationResult {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  try {
    const firstPass = inspectAndCollectEdits(code);
    let autofixedCode = code;
    if (firstPass.edits.length > 0) {
      autofixedCode = applyEdits(code, firstPass.edits).replace(/\s{2,}(?=[>])/g, '');
      // Normalize redundant spaces between JSX attributes
      autofixedCode = autofixedCode.replace(/<([A-Za-z0-9_]+)\s{2,}/g, '<$1 ');
    }

    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return {
      passed: firstPass.diagnostics.length === 0,
      durationMs: Number(Math.max(0.1, t1 - t0).toFixed(2)),
      diagnostics: firstPass.diagnostics,
      autofixedCode,
    };
  } catch (error) {
    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const message = error instanceof Error ? error.message : 'Unable to parse JSX snippet';
    return {
      passed: false,
      durationMs: Number(Math.max(0.1, t1 - t0).toFixed(2)),
      diagnostics: [
        {
          ruleId: 'spinnaker/syntax-error',
          severity: 'error',
          message,
          suggestion: 'Provide valid TypeScript/JSX syntax to run AST verification.',
          line: 1,
          column: 1,
        },
      ],
      autofixedCode: code,
    };
  }
}
