import { parse } from '@babel/parser';
import { SPACING_TOKENS } from '@spinnaker/tokens';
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

export type FixSafety = 'safe' | 'review-required';

export interface VerifyUiSnippetOptions {
  filePath?: string;
}

export interface VerificationDiagnostic {
  id: string;
  ruleId: HardSteerRuleId;
  severity: 'error';
  filePath: string;
  message: string;
  suggestion: string;
  line: number;
  column: number;
  fixable: boolean;
  fixSafety: FixSafety;
}

export interface SnippetVerificationResult {
  passed: boolean;
  filePath: string;
  durationMs: number;
  diagnostics: VerificationDiagnostic[];
  autofixedCode: string;
  safeAutofixedCode: string;
  safeFixCount: number;
  reviewRequiredCount: number;
}

interface TextEdit {
  start: number;
  end: number;
  replacement: string;
}

type PendingDiagnostic = Omit<VerificationDiagnostic, 'id' | 'filePath'>;

interface StyleBlockingDetails {
  approximateValues: string[];
  unsupportedProps: string[];
  dynamicStyle: boolean;
}

const RAW_DOM_TAGS = new Set(['div', 'span', 'button']);
const MONETARY_PROP_NAMES = new Set(['amount', 'value', 'price', 'fee', 'total', 'balance', 'tax']);
const RATE_PROP_NAMES = new Set(['delta', 'rate', 'bps']);

const LAYOUT_TOKEN_PROPS = [
  'padding',
  'paddingX',
  'paddingY',
  'backgroundColor',
  'keyline',
  'radius',
  'elevation',
  'width',
] as const;

// Derived directly from public @spinnaker/ui primitive prop types (Box, Stack, Inline, Text, Button).
const PRIMITIVE_SUPPORTED_TOKEN_PROPS: Readonly<Record<string, ReadonlySet<string>>> = {
  Box: new Set(LAYOUT_TOKEN_PROPS),
  Stack: new Set([...LAYOUT_TOKEN_PROPS, 'gap']),
  Inline: new Set([...LAYOUT_TOKEN_PROPS, 'gap']),
  Text: new Set(['color']),
  Button: new Set(),
};

const BOX_PUBLIC_PROPS: ReadonlySet<string> = new Set([
  ...LAYOUT_TOKEN_PROPS,
  'as',
  'children',
  'id',
  'role',
  'aria-label',
  'aria-labelledby',
  'data-testid',
  'data-spinnaker-anchor',
  'data-spinnaker-id',
  'data-spinnaker-list-key',
  'key',
]);

const STACK_PUBLIC_PROPS: ReadonlySet<string> = new Set([
  ...LAYOUT_TOKEN_PROPS,
  'gap',
  'alignX',
  'as',
  'children',
  'id',
  'aria-label',
  'data-testid',
  'data-spinnaker-anchor',
  'data-spinnaker-id',
  'key',
]);

const INLINE_PUBLIC_PROPS: ReadonlySet<string> = new Set([
  ...LAYOUT_TOKEN_PROPS,
  'gap',
  'alignX',
  'alignY',
  'wrap',
  'as',
  'children',
  'id',
  'role',
  'aria-label',
  'data-testid',
  'data-spinnaker-anchor',
  'data-spinnaker-id',
  'key',
]);

const TEXT_PUBLIC_PROPS: ReadonlySet<string> = new Set([
  'as',
  'variant',
  'color',
  'tabular',
  'htmlFor',
  'id',
  'children',
  'data-testid',
  'key',
]);

const PRIMITIVE_PUBLIC_PROPS: Readonly<Record<string, ReadonlySet<string>>> = {
  Box: BOX_PUBLIC_PROPS,
  Stack: STACK_PUBLIC_PROPS,
  Inline: INLINE_PUBLIC_PROPS,
  Text: TEXT_PUBLIC_PROPS,
};

// Derived from ButtonProps: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'style'> plus Button-specific props.
const BUTTON_ALLOWED_HTML_PROPS: ReadonlySet<string> = new Set([
  'variant',
  'size',
  'children',
  'key',
  'type',
  'disabled',
  'name',
  'value',
  'form',
  'formAction',
  'formEncType',
  'formMethod',
  'formNoValidate',
  'formTarget',
  'autoFocus',
  'id',
  'title',
  'tabIndex',
  'role',
  'dir',
  'lang',
  'hidden',
  'draggable',
  'onClick',
  'onDoubleClick',
  'onFocus',
  'onBlur',
  'onKeyDown',
  'onKeyUp',
  'onKeyPress',
  'onMouseDown',
  'onMouseUp',
  'onMouseEnter',
  'onMouseLeave',
  'onPointerDown',
  'onPointerUp',
]);

function supportsTokenProp(targetComponent: string | null, propName: string): boolean {
  if (!targetComponent) return false;
  return PRIMITIVE_SUPPORTED_TOKEN_PROPS[targetComponent]?.has(propName) ?? false;
}

function supportsRemainingProp(targetComponent: string, attrName: string): boolean {
  if (targetComponent === 'Button') {
    if (attrName === 'className' || attrName === 'style') return false;
    if (attrName.startsWith('aria-') || attrName.startsWith('data-')) return true;
    return BUTTON_ALLOWED_HTML_PROPS.has(attrName);
  }
  return PRIMITIVE_PUBLIC_PROPS[targetComponent]?.has(attrName) ?? false;
}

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

function createAttributeRemovalEdit(source: string, start: number, end: number): TextEdit {
  let cursor = start;
  while (cursor > 0 && (source[cursor - 1] === ' ' || source[cursor - 1] === '\t')) {
    cursor--;
  }
  if (cursor > 0 && source[cursor - 1] !== '\n' && source[cursor - 1] !== '\r') {
    return { start: cursor, end, replacement: '' };
  }

  let after = end;
  while (after < source.length && (source[after] === ' ' || source[after] === '\t')) {
    after++;
  }
  if (source[after] === '\r' && source[after + 1] === '\n') {
    return { start: cursor, end: after + 2, replacement: '' };
  }
  if (source[after] === '\n' || source[after] === '\r') {
    return { start: cursor, end: after + 1, replacement: '' };
  }
  return { start, end: after, replacement: '' };
}

function resolveTargetTag(
  tagName: string | null,
  tailwindMapped: ReturnType<typeof mapTailwindClassList> | null,
): string | null {
  if (!tagName || !RAW_DOM_TAGS.has(tagName)) {
    return tagName;
  }
  if (tagName === 'button') return 'Button';
  if (tagName === 'span') return tailwindMapped?.isFlexRow ? 'Inline' : 'Text';
  if (tailwindMapped?.isFlexCol) return 'Stack';
  if (tailwindMapped?.isFlexRow) return 'Inline';
  return 'Box';
}

function inspectAndCollectEdits(
  code: string,
  filePath: string,
): {
  diagnostics: VerificationDiagnostic[];
  allEdits: TextEdit[];
  safeEdits: TextEdit[];
} {
  const ast = parse(code, {
    sourceType: 'module',
    plugins: ['jsx', 'typescript'],
    errorRecovery: false,
  });

  const pendingDiagnostics: PendingDiagnostic[] = [];
  const allEdits: TextEdit[] = [];
  const safeEdits: TextEdit[] = [];

  walkAst(ast, (node) => {
    if (node.type !== 'JSXElement') return;

    const opening = node.openingElement as AstNode;
    const closing = node.closingElement as AstNode | null;
    const tagName = getJsxTagName(opening.name as AstNode | undefined);
    const attributes = (opening.attributes as AstNode[]) ?? [];
    const children = (node.children as AstNode[]) ?? [];

    let styleColorToken: string | null = null;
    let safeStyleColorToken: string | null = null;
    let stylePaddingToken: string | null = null;
    let styleBgToken: string | null = null;
    let tailwindMapped: ReturnType<typeof mapTailwindClassList> | null = null;

    const existingStaticAttrNames = new Set<string>();
    const emittedSafePropNames = new Set<string>();
    const safeReplacedAttrs = new Set<AstNode>();
    const elementCandidateSafeEdits: TextEdit[] = [];
    const candidateSafeDiagIndices: number[] = [];
    let styleBlockingDetails: StyleBlockingDetails | null = null;

    // Pre-scan attributes to resolve target primitive and track static prop names for duplicate detection.
    for (const attr of attributes) {
      if (attr.type !== 'JSXAttribute') continue;
      const attrNameNode = attr.name as AstNode;
      const attrName = typeof attrNameNode.name === 'string' ? attrNameNode.name : '';
      if (attrName && attrName !== 'className' && attrName !== 'style') {
        existingStaticAttrNames.add(attrName);
      }
      if (attrName !== 'className' || tailwindMapped) continue;
      const clsValue = getStringLiteralValue(attr.value as AstNode | undefined);
      if (!clsValue) continue;
      const tokens = clsValue.split(/\s+/).filter(Boolean);
      if (tokens.some(isTailwindUtilityClass)) {
        tailwindMapped = mapTailwindClassList(clsValue);
      }
    }

    const resolvedTagName = resolveTargetTag(tagName, tailwindMapped);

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
          if (tailwindHits.length > 0 && tailwindMapped) {
            const suggestions: string[] = [];
            const emittedPropNames: string[] = [];
            if (tailwindMapped.padding) {
              emittedPropNames.push('padding');
              suggestions.push(`padding="${tailwindMapped.padding}"`);
            }
            if (tailwindMapped.paddingX) {
              emittedPropNames.push('paddingX');
              suggestions.push(`paddingX="${tailwindMapped.paddingX}"`);
            }
            if (tailwindMapped.paddingY) {
              emittedPropNames.push('paddingY');
              suggestions.push(`paddingY="${tailwindMapped.paddingY}"`);
            }
            if (tailwindMapped.gap) {
              emittedPropNames.push('gap');
              suggestions.push(`gap="${tailwindMapped.gap}"`);
            }
            if (tailwindMapped.backgroundColor) {
              emittedPropNames.push('backgroundColor');
              suggestions.push(`backgroundColor="${tailwindMapped.backgroundColor}"`);
            }
            if (tailwindMapped.radius) {
              emittedPropNames.push('radius');
              suggestions.push(`radius="${tailwindMapped.radius}"`);
            }
            if (tailwindMapped.keyline) {
              emittedPropNames.push('keyline');
              suggestions.push(`keyline="${tailwindMapped.keyline}"`);
            }

            const hasArbitraryTailwindHex = tokens.some(
              (tok) => tok.startsWith('bg-[#') || tok.startsWith('text-[#'),
            );
            const unsupportedProps = emittedPropNames.filter(
              (propName) => !supportsTokenProp(resolvedTagName, propName),
            );
            const duplicateProps = emittedPropNames.filter(
              (propName) =>
                existingStaticAttrNames.has(propName) || emittedSafePropNames.has(propName),
            );
            const hasSafeTailwind =
              tailwindMapped.unrecognizedClasses.length === 0 &&
              !hasArbitraryTailwindHex &&
              !tailwindMapped.textColor &&
              emittedPropNames.length > 0 &&
              unsupportedProps.length === 0 &&
              duplicateProps.length === 0;

            if (suggestions.length === 0) suggestions.push('padding="space.200"');

            const fixSafety: FixSafety = hasSafeTailwind ? 'safe' : 'review-required';
            const suggestionText = hasSafeTailwind
              ? `Replace with semantic @spinnaker/tokens props: ${suggestions.join(' ')}`
              : duplicateProps.length > 0
                ? `Cannot emit duplicate prop(s) already declared on element: ${duplicateProps.join(', ')}. Review manually.`
                : unsupportedProps.length > 0
                  ? `Target <${resolvedTagName ?? 'element'}> does not support ${unsupportedProps.join(', ')}; review layout wrapper manually (${suggestions.join(' ')}).`
                  : `Review replacement manually before dropping unmapped/approximate classes (${suggestions.join(' ')}).`;

            const diagIndex = pendingDiagnostics.length;
            pendingDiagnostics.push({
              ruleId: 'spinnaker/no-hardcoded-style-values',
              severity: 'error',
              message: `Disallowed Tailwind utility classes "${tailwindHits.join(' ')}" in className.`,
              suggestion: suggestionText,
              line: attrLoc.line,
              column: attrLoc.column + 1,
              fixable: true,
              fixSafety,
            });

            if (typeof attr.start === 'number' && typeof attr.end === 'number') {
              const edit: TextEdit = {
                start: attr.start,
                end: attr.end,
                replacement: suggestions.join(' '),
              };
              allEdits.push(edit);
              if (hasSafeTailwind) {
                safeReplacedAttrs.add(attr);
                for (const propName of emittedPropNames) {
                  emittedSafePropNames.add(propName);
                }
                elementCandidateSafeEdits.push(edit);
                candidateSafeDiagIndices.push(diagIndex);
              }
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
          const emittedStylePropNames: string[] = [];
          const unmappedStyleKeys: string[] = [];
          const approximateReasons: string[] = [];
          const unsupportedPropReasons: string[] = [];
          const styleDiagnostics: PendingDiagnostic[] = [];
          let hasViolation = false;
          let hasUnmappedProp = false;
          let hasApproximateValue = false;
          let elementStyleColor: string | null = null;

          for (const prop of props) {
            if (prop.type !== 'ObjectProperty') {
              hasUnmappedProp = true;
              unmappedStyleKeys.push('...spread');
              unsupportedPropReasons.push('spread style entries cannot be mapped statically');
              continue;
            }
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
              const isExactColor = suggestion.hex.toLowerCase() === strVal.trim().toLowerCase();
              let unsupportedTargetNote: string | null = null;

              if (!isExactColor) {
                hasApproximateValue = true;
                approximateReasons.push(
                  `${keyName || 'color'} ${strVal} has no exact semantic token match`,
                );
              }
              if (roleHint === 'text') {
                styleColorToken = suggestion.token;
                if (tagName === 'Text') {
                  elementStyleColor = suggestion.token;
                  emittedStylePropNames.push('color');
                  replacements.push(`color="${suggestion.token}"`);
                } else if (tagName === 'span' && resolvedTagName === 'Text') {
                  elementStyleColor = suggestion.token;
                  emittedStylePropNames.push('color');
                } else {
                  hasUnmappedProp = true;
                  unsupportedTargetNote = `Target <${resolvedTagName ?? 'element'}> does not support color; wrap text in <Text color="${suggestion.token}">.`;
                  unsupportedPropReasons.push(
                    `${keyName}: ${strVal} has no supported ${resolvedTagName ?? 'target'} prop`,
                  );
                }
              } else if (roleHint === 'surface') {
                styleBgToken = suggestion.token;
                emittedStylePropNames.push('backgroundColor');
                replacements.push(`backgroundColor="${suggestion.token}"`);
                if (!supportsTokenProp(resolvedTagName, 'backgroundColor')) {
                  hasUnmappedProp = true;
                  unsupportedTargetNote = `Target <${resolvedTagName ?? 'element'}> does not support backgroundColor; move surface styling to a layout container.`;
                  unsupportedPropReasons.push(
                    `${keyName}: ${strVal} has no supported ${resolvedTagName ?? 'target'} prop`,
                  );
                }
              } else {
                hasUnmappedProp = true;
                unmappedStyleKeys.push(keyName || 'expression');
                unsupportedPropReasons.push(
                  `${keyName || 'style property'}: ${strVal} has no supported ${resolvedTagName ?? 'target'} prop`,
                );
              }
              styleDiagnostics.push({
                ruleId: 'spinnaker/no-hardcoded-style-values',
                severity: 'error',
                message: `Hardcoded color "${strVal}" in inline style.${keyName}.`,
                suggestion: unsupportedTargetNote
                  ? unsupportedTargetNote
                  : isExactColor
                    ? `Use semantic token "${suggestion.token}" (${suggestion.hex}) from @spinnaker/tokens.`
                    : `Nearest semantic token is "${suggestion.token}" (${suggestion.hex}); verify visual intent before replacing "${strVal}".`,
                line: prop.loc?.start.line ?? attrLoc.line,
                column: (prop.loc?.start.column ?? attrLoc.column) + 1,
                fixable: true,
                fixSafety: 'review-required',
              });
            } else if (
              (strVal && PX_LITERAL_REGEX.test(strVal)) ||
              (numVal !== null && /padding|gap|margin|radius/i.test(keyName))
            ) {
              hasViolation = true;
              const rawInput = strVal ?? numVal ?? 8;
              const token = suggestSpacingTokenForCss(rawInput);
              const numericPx =
                numVal !== null
                  ? numVal
                  : strVal !== null
                    ? Number.parseFloat(strVal.replace(/px$/i, '').trim())
                    : Number.NaN;
              const isExactSpacing =
                Number.isFinite(numericPx) && SPACING_TOKENS[token] === `${numericPx}px`;
              let unsupportedTargetNote: string | null = null;

              if (!isExactSpacing) {
                hasApproximateValue = true;
              }
              if (keyName === 'padding') {
                stylePaddingToken = token;
                emittedStylePropNames.push('padding');
                replacements.push(`padding="${token}"`);
                if (!supportsTokenProp(resolvedTagName, 'padding')) {
                  hasUnmappedProp = true;
                  unsupportedTargetNote = `Target <${resolvedTagName ?? 'element'}> does not support padding; move spacing to a layout container.`;
                  unsupportedPropReasons.push(
                    `${keyName}: ${String(rawInput)} has no supported ${resolvedTagName ?? 'target'} prop`,
                  );
                } else if (!isExactSpacing) {
                  approximateReasons.push(
                    `${keyName} ${String(rawInput)} has no exact spacing token match`,
                  );
                }
              } else if (keyName === 'gap') {
                emittedStylePropNames.push('gap');
                replacements.push(`gap="${token}"`);
                if (!supportsTokenProp(resolvedTagName, 'gap')) {
                  hasUnmappedProp = true;
                  unsupportedTargetNote = `Target <${resolvedTagName ?? 'element'}> does not support gap; use <Stack> or <Inline> instead.`;
                  unsupportedPropReasons.push(
                    `${keyName}: ${String(rawInput)} has no supported ${resolvedTagName ?? 'target'} prop`,
                  );
                } else if (!isExactSpacing) {
                  approximateReasons.push(
                    `${keyName} ${String(rawInput)} has no exact spacing token match`,
                  );
                }
              } else {
                hasUnmappedProp = true;
                unmappedStyleKeys.push(keyName || 'expression');
                unsupportedPropReasons.push(
                  `${keyName || 'style property'}: ${String(rawInput)} has no supported ${resolvedTagName ?? 'target'} prop`,
                );
              }
              styleDiagnostics.push({
                ruleId: 'spinnaker/no-hardcoded-style-values',
                severity: 'error',
                message: `Hardcoded pixel metric "${String(rawInput)}" in inline style.${keyName}.`,
                suggestion: unsupportedTargetNote
                  ? unsupportedTargetNote
                  : `Use spacing token "${token}" from @spinnaker/tokens.`,
                line: prop.loc?.start.line ?? attrLoc.line,
                column: (prop.loc?.start.column ?? attrLoc.column) + 1,
                fixable: true,
                fixSafety: 'review-required',
              });
            } else {
              hasUnmappedProp = true;
              unmappedStyleKeys.push(keyName || 'expression');
              const literalValue =
                strVal !== null
                  ? strVal
                  : numVal !== null
                    ? String(numVal)
                    : valNode.type === 'BooleanLiteral'
                      ? String(Boolean(valNode.value))
                      : null;
              if (keyName && literalValue !== null) {
                unsupportedPropReasons.push(
                  `${keyName}: ${literalValue} has no supported ${resolvedTagName ?? 'target'} prop`,
                );
              } else if (keyName) {
                unsupportedPropReasons.push(
                  `${keyName} has no supported ${resolvedTagName ?? 'target'} prop`,
                );
              } else {
                unsupportedPropReasons.push(
                  `dynamic style property has no supported ${resolvedTagName ?? 'target'} prop`,
                );
              }
            }
          }

          const seenStyleProps = new Set<string>();
          const duplicateStyleProps = new Set<string>();
          for (const propName of emittedStylePropNames) {
            if (
              seenStyleProps.has(propName) ||
              existingStaticAttrNames.has(propName) ||
              emittedSafePropNames.has(propName)
            ) {
              duplicateStyleProps.add(propName);
            }
            seenStyleProps.add(propName);
          }

          const hasMappedReplacement =
            replacements.length > 0 || (elementStyleColor !== null && resolvedTagName === 'Text');
          const isSafeStyleAttribute =
            hasViolation &&
            !hasUnmappedProp &&
            !hasApproximateValue &&
            hasMappedReplacement &&
            duplicateStyleProps.size === 0;

          if (!isSafeStyleAttribute) {
            styleBlockingDetails = {
              approximateValues: [...new Set(approximateReasons)],
              unsupportedProps: [...new Set(unsupportedPropReasons)],
              dynamicStyle: false,
            };
          }

          if (isSafeStyleAttribute && elementStyleColor && resolvedTagName === 'Text') {
            safeStyleColorToken = elementStyleColor;
          }

          const duplicateNote =
            duplicateStyleProps.size > 0
              ? `Cannot emit duplicate prop(s) already declared on element: ${[...duplicateStyleProps].join(', ')}. Review manually.`
              : null;

          const uniqueUnmappedKeys = [...new Set(unmappedStyleKeys)];
          const unmappedStyleNote =
            !isSafeStyleAttribute && uniqueUnmappedKeys.length > 0 && duplicateStyleProps.size === 0
              ? `Unmapped style property (${uniqueUnmappedKeys.join(', ')}) also prevents safe automatic removal of style.`
              : null;

          for (const styleDiag of styleDiagnostics) {
            const diagIndex = pendingDiagnostics.length;
            pendingDiagnostics.push({
              ...styleDiag,
              suggestion:
                duplicateNote ??
                (unmappedStyleNote
                  ? `${styleDiag.suggestion} ${unmappedStyleNote}`
                  : styleDiag.suggestion),
              fixSafety: isSafeStyleAttribute ? 'safe' : 'review-required',
            });
            if (isSafeStyleAttribute) {
              candidateSafeDiagIndices.push(diagIndex);
            }
          }

          if (hasViolation && typeof attr.start === 'number' && typeof attr.end === 'number') {
            const allReplacements = [...replacements];
            if (!stylePaddingToken && tagName === 'div' && allReplacements.length === 0) {
              allReplacements.push('padding="space.200"');
            }
            const allReplacementText = allReplacements.join(' ');
            allEdits.push(
              allReplacementText === ''
                ? createAttributeRemovalEdit(code, attr.start, attr.end)
                : { start: attr.start, end: attr.end, replacement: allReplacementText },
            );
            if (isSafeStyleAttribute) {
              const safeReplacementText = replacements.join(' ');
              safeReplacedAttrs.add(attr);
              for (const propName of emittedStylePropNames) {
                emittedSafePropNames.add(propName);
              }
              elementCandidateSafeEdits.push(
                safeReplacementText === ''
                  ? createAttributeRemovalEdit(code, attr.start, attr.end)
                  : { start: attr.start, end: attr.end, replacement: safeReplacementText },
              );
            }
          }
        } else {
          styleBlockingDetails = {
            approximateValues: [],
            unsupportedProps: [],
            dynamicStyle: true,
          };
        }
      }

      if (MONETARY_PROP_NAMES.has(attrName) || RATE_PROP_NAMES.has(attrName)) {
        const numericVal = getNumericLiteralValue(attr.value as AstNode | undefined);
        if (numericVal !== null) {
          const isRate = RATE_PROP_NAMES.has(attrName);
          const replacementExpr = isRate
            ? `{basisPoints(${Math.round(numericVal * 100)})}`
            : `{currencyAmount(${Math.round(numericVal * 100)}, 'EUR')}`;
          pendingDiagnostics.push({
            ruleId: 'spinnaker/no-bare-financial-number',
            severity: 'error',
            message: `Bare JS number "${numericVal}" passed to financial prop "${attrName}".`,
            suggestion: isRate
              ? `Manual review required: wrap with ${replacementExpr} and ensure basisPoints is imported.`
              : `Manual review required: wrap with ${replacementExpr} after confirming currency (EUR is not assumed safely) and importing currencyAmount.`,
            line: attrLoc.line,
            column: attrLoc.column + 1,
            fixable: true,
            fixSafety: 'review-required',
          });
          if (
            attr.value &&
            typeof (attr.value as AstNode).start === 'number' &&
            typeof (attr.value as AstNode).end === 'number'
          ) {
            allEdits.push({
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

      const explicitSymbol = match[1];
      const currency = currencyFromSymbol(explicitSymbol);
      const majorStr = (match[2] ?? '0').replaceAll(',', '');
      const minorStr = match[3] ?? '00';
      const minorUnits = Number.parseInt(majorStr, 10) * 100 + Number.parseInt(minorStr, 10);
      const formattedCall = `{formatCurrency(currencyAmount(${minorUnits}, '${currency}'))}`;
      const textColor = styleColorToken ?? tailwindMapped?.textColor ?? 'text.primary';

      pendingDiagnostics.push({
        ruleId: 'spinnaker/no-bare-financial-number',
        severity: 'error',
        message: `Bare decimal financial literal "${rawText.trim()}" rendered directly in JSX.`,
        suggestion: explicitSymbol
          ? `Manual review required: wrap with ${formattedCall} inside <Text color="${textColor}"> and ensure formatting helpers are imported.`
          : `Manual review required: no currency symbol is present, so "${currency}" cannot be assumed automatically; confirm currency and wrap with formatCurrency(currencyAmount(...)).`,
        line: child.loc?.start.line ?? opening.loc?.start.line ?? 1,
        column: (child.loc?.start.column ?? 0) + 1,
        fixable: true,
        fixSafety: 'review-required',
      });

      if (typeof child.start === 'number' && typeof child.end === 'number') {
        const needsTextWrap = tagName !== 'Text';
        const replacement = needsTextWrap
          ? `<Text color="${textColor}">${formattedCall}</Text>`
          : formattedCall;
        wrappedBareFinancialChild = needsTextWrap;
        allEdits.push({
          start: child.start,
          end: child.end,
          replacement,
        });
      }
    }

    // 3. Raw DOM primitive check (<div>, <span>, <button>) with atomic element-level safety.
    if (tagName && RAW_DOM_TAGS.has(tagName) && resolvedTagName) {
      const targetTag = resolvedTagName;
      const hasSpreadAttr = attributes.some((attr) => attr.type === 'JSXSpreadAttribute');
      const unsupportedRemainingAttrs: string[] = [];
      const remainingAttrNames = new Set<string>();

      for (const attr of attributes) {
        if (attr.type !== 'JSXAttribute' || safeReplacedAttrs.has(attr)) continue;
        const attrNameNode = attr.name as AstNode;
        const attrName = typeof attrNameNode.name === 'string' ? attrNameNode.name : '';
        if (!attrName) continue;
        remainingAttrNames.add(attrName);
        if (!supportsRemainingProp(targetTag, attrName)) {
          unsupportedRemainingAttrs.push(attrName);
        }
      }

      const hasExtraPropConflict =
        targetTag === 'Text' &&
        (remainingAttrNames.has('as') ||
          (safeStyleColorToken !== null && remainingAttrNames.has('color')));

      const isSafeRawDomRewrite =
        !hasSpreadAttr && unsupportedRemainingAttrs.length === 0 && !hasExtraPropConflict;

      const uniqueUnsupportedAttrs = [...new Set(unsupportedRemainingAttrs)];
      const activeStyleDetails = uniqueUnsupportedAttrs.includes('style')
        ? styleBlockingDetails
        : null;
      const otherUnsupportedAttrs = uniqueUnsupportedAttrs.filter((name) => name !== 'style');
      const styleReasons = activeStyleDetails
        ? [...activeStyleDetails.approximateValues, ...activeStyleDetails.unsupportedProps]
        : [];
      const styleClause = activeStyleDetails
        ? activeStyleDetails.dynamicStyle || styleReasons.length === 0
          ? `inline styles cannot be statically mapped to supported ${targetTag} props`
          : `inline styles cannot be mapped safely (${styleReasons.join('; ')})`
        : null;

      if (isSafeRawDomRewrite) {
        safeEdits.push(...elementCandidateSafeEdits);
      } else {
        const blockReason = hasSpreadAttr
          ? 'JSX spread attributes'
          : hasExtraPropConflict
            ? 'conflicting existing Text prop(s)'
            : styleClause
              ? otherUnsupportedAttrs.length > 0
                ? `unsupported attribute(s) (${otherUnsupportedAttrs.join(', ')}) and ${styleClause}`
                : styleClause
              : `unsupported attribute(s): ${uniqueUnsupportedAttrs.join(', ')}`;
        for (const diagIndex of candidateSafeDiagIndices) {
          const existingDiag = pendingDiagnostics[diagIndex];
          if (!existingDiag) continue;
          pendingDiagnostics[diagIndex] = {
            ...existingDiag,
            fixSafety: 'review-required',
            suggestion: `Cannot apply automatically because <${tagName}> cannot be safely converted to <${targetTag}>: ${blockReason}.`,
          };
        }
      }

      const rawDomSuggestion = isSafeRawDomRewrite
        ? `Replace <${tagName}> with <${targetTag}> from @spinnaker/ui.`
        : hasSpreadAttr
          ? `Cannot safely convert <${tagName}> to <${targetTag}> because JSX spread attributes cannot be verified statically; migrate manually.`
          : hasExtraPropConflict
            ? `Cannot safely convert <${tagName}> to <${targetTag}> because existing props conflict with generated attributes; migrate manually.`
            : styleClause
              ? otherUnsupportedAttrs.length === 0
                ? `Cannot safely convert <${tagName}> to <${targetTag}>: ${styleClause}. Removing these styles would change the component's appearance.`
                : `Cannot safely convert <${tagName}> to <${targetTag}>: unsupported attribute(s) remain (${otherUnsupportedAttrs.join(', ')}), and ${styleClause}. Removing these styles would change the component's appearance.`
              : `Cannot safely convert <${tagName}> to <${targetTag}> while unsupported attribute(s) remain: ${uniqueUnsupportedAttrs.join(', ')}.`;

      pendingDiagnostics.push({
        ruleId: 'spinnaker/no-raw-dom-primitives',
        severity: 'error',
        message: `Raw HTML element <${tagName}> is disallowed in product views.`,
        suggestion: rawDomSuggestion,
        line: opening.loc?.start.line ?? 1,
        column: (opening.loc?.start.column ?? 0) + 1,
        fixable: true,
        fixSafety: isSafeRawDomRewrite ? 'safe' : 'review-required',
      });

      const openingName = opening.name as AstNode;
      if (typeof openingName.start === 'number' && typeof openingName.end === 'number') {
        const allExtraProps =
          targetTag === 'Text'
            ? ` as="span"${styleColorToken ? ` color="${styleColorToken}"` : ''}`
            : targetTag === 'Box' &&
                !stylePaddingToken &&
                !styleBgToken &&
                wrappedBareFinancialChild
              ? ''
              : '';
        allEdits.push({
          start: openingName.start,
          end: openingName.end,
          replacement: `${targetTag}${allExtraProps}`,
        });

        if (isSafeRawDomRewrite) {
          const safeExtraProps =
            targetTag === 'Text'
              ? ` as="span"${safeStyleColorToken ? ` color="${safeStyleColorToken}"` : ''}`
              : '';
          safeEdits.push({
            start: openingName.start,
            end: openingName.end,
            replacement: `${targetTag}${safeExtraProps}`,
          });
        }
      }

      if (closing) {
        const closingName = closing.name as AstNode;
        if (typeof closingName.start === 'number' && typeof closingName.end === 'number') {
          const closingEdit: TextEdit = {
            start: closingName.start,
            end: closingName.end,
            replacement: targetTag,
          };
          allEdits.push(closingEdit);
          if (isSafeRawDomRewrite) {
            safeEdits.push(closingEdit);
          }
        }
      }
    } else {
      safeEdits.push(...elementCandidateSafeEdits);
    }
  });

  const diagnostics: VerificationDiagnostic[] = pendingDiagnostics.map((diag, index) => ({
    ...diag,
    id: `${diag.ruleId}:${diag.line}:${diag.column}:${index + 1}`,
    filePath,
  }));

  return { diagnostics, allEdits, safeEdits };
}

/**
 * Browser-safe AST hard-steer verifier & deterministic autofixer.
 * Separates legacy full autofixes (`autofixedCode`) from strictly non-speculative fixes (`safeAutofixedCode`).
 */
export function verifyUiSnippet(
  code: string,
  options?: VerifyUiSnippetOptions,
): SnippetVerificationResult {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const filePath = options?.filePath?.trim() || 'Snippet.tsx';

  try {
    const firstPass = inspectAndCollectEdits(code, filePath);
    const autofixedCode =
      firstPass.allEdits.length > 0 ? applyEdits(code, firstPass.allEdits) : code;
    const safeAutofixedCode =
      firstPass.safeEdits.length > 0 ? applyEdits(code, firstPass.safeEdits) : code;
    const safeFixCount = firstPass.diagnostics.filter(
      (diag) => diag.fixable && diag.fixSafety === 'safe',
    ).length;
    const reviewRequiredCount = firstPass.diagnostics.filter(
      (diag) => diag.fixSafety === 'review-required',
    ).length;

    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return {
      passed: firstPass.diagnostics.length === 0,
      filePath,
      durationMs: Number(Math.max(0.1, t1 - t0).toFixed(2)),
      diagnostics: firstPass.diagnostics,
      autofixedCode,
      safeAutofixedCode,
      safeFixCount,
      reviewRequiredCount,
    };
  } catch (error) {
    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const syntaxError = error as {
      message?: string;
      loc?: { line?: number; column?: number };
    };
    const message = error instanceof Error ? error.message : 'Unable to parse JSX snippet';
    const line =
      typeof syntaxError?.loc?.line === 'number' && syntaxError.loc.line >= 1
        ? syntaxError.loc.line
        : 1;
    const column =
      typeof syntaxError?.loc?.column === 'number' && syntaxError.loc.column >= 0
        ? syntaxError.loc.column + 1
        : 1;

    return {
      passed: false,
      filePath,
      durationMs: Number(Math.max(0.1, t1 - t0).toFixed(2)),
      diagnostics: [
        {
          id: `spinnaker/syntax-error:${line}:${column}:1`,
          ruleId: 'spinnaker/syntax-error',
          severity: 'error',
          filePath,
          message,
          suggestion: 'Provide valid TypeScript/JSX syntax to run AST verification.',
          line,
          column,
          fixable: false,
          fixSafety: 'review-required',
        },
      ],
      autofixedCode: code,
      safeAutofixedCode: code,
      safeFixCount: 0,
      reviewRequiredCount: 1,
    };
  }
}
