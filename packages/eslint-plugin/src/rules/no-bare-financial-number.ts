import type { Rule } from 'eslint';

interface JsxAttributeNode {
  type: 'JSXAttribute';
  name?: { type?: string; name?: string };
  value?: {
    type?: string;
    expression?: {
      type?: string;
      value?: unknown;
      operator?: string;
      argument?: { type?: string; value?: unknown };
    };
  } | null;
}

interface JsxTextNode {
  type: 'JSXText';
  value?: string;
}

const MONETARY_PROPS = new Set(['amount', 'value', 'price', 'fee', 'total', 'balance', 'tax']);
const RATE_PROPS = new Set(['delta', 'rate', 'bps']);
const DECIMAL_MONEY_TEXT = /^\s*([€$£])?\s*(\d{1,3}(?:,\d{3})*|\d+)\.(\d{2})\s*$/;

export const noBareFinancialNumberRule: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow bare JS numeric literals for monetary/rate values; require CurrencyAmount or BasisPoints.',
      recommended: true,
    },
    fixable: 'code',
    schema: [],
    messages: {
      bareProp:
        'Bare numeric literal "{{value}}" passed to financial prop "{{prop}}". Use {{replacement}} instead.',
      bareText:
        'Bare decimal financial literal "{{value}}" in JSX text. Wrap with {{replacement}}.',
    },
  },
  create(context) {
    return {
      JSXAttribute(rawNode: unknown) {
        const attr = rawNode as JsxAttributeNode;
        const propName = attr.name?.name;
        if (!propName || (!MONETARY_PROPS.has(propName) && !RATE_PROPS.has(propName))) {
          return;
        }
        if (attr.value?.type !== 'JSXExpressionContainer') return;
        const expr = attr.value.expression;
        let numericVal: number | null = null;
        if (expr?.type === 'Literal' && typeof expr.value === 'number') {
          numericVal = expr.value;
        } else if (
          expr?.type === 'UnaryExpression' &&
          expr.operator === '-' &&
          expr.argument?.type === 'Literal' &&
          typeof expr.argument.value === 'number'
        ) {
          numericVal = -expr.argument.value;
        }
        if (numericVal === null) return;

        const isRate = RATE_PROPS.has(propName);
        const replacement = isRate
          ? `{basisPoints(${Math.round(numericVal * 100)})}`
          : `{currencyAmount(${Math.round(numericVal * 100)}, 'EUR')}`;

        context.report({
          node: attr.value as unknown as Rule.Node,
          messageId: 'bareProp',
          data: { value: String(numericVal), prop: propName, replacement },
          fix(fixer) {
            return fixer.replaceText(attr.value as unknown as Rule.Node, replacement);
          },
        });
      },
      JSXText(rawNode: unknown) {
        const textNode = rawNode as JsxTextNode;
        const raw = textNode.value ?? '';
        const match = DECIMAL_MONEY_TEXT.exec(raw);
        if (!match) return;

        const symbol = match[1];
        const currency = symbol === '£' ? 'GBP' : symbol === '$' ? 'USD' : 'EUR';
        const major = Number.parseInt((match[2] ?? '0').replaceAll(',', ''), 10);
        const minor = Number.parseInt(match[3] ?? '00', 10);
        const minorUnits = major * 100 + minor;
        const replacement = `{formatCurrency(currencyAmount(${minorUnits}, '${currency}'))}`;

        context.report({
          node: textNode as unknown as Rule.Node,
          messageId: 'bareText',
          data: { value: raw.trim(), replacement },
          fix(fixer) {
            return fixer.replaceText(textNode as unknown as Rule.Node, replacement);
          },
        });
      },
    };
  },
};
