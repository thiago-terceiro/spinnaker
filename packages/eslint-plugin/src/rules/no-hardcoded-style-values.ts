import type { Rule } from 'eslint';
import {
  isTailwindUtilityClass,
  mapTailwindClassList,
  suggestColorTokenForCss,
  suggestSpacingTokenForCss,
} from '../core/tokenSuggestions.js';

interface JsxAttributeNode {
  type: 'JSXAttribute';
  name?: { type?: string; name?: string };
  value?: {
    type?: string;
    value?: unknown;
    expression?: {
      type?: string;
      properties?: Array<{
        type?: string;
        key?: { name?: string; value?: string };
        value?: { type?: string; value?: unknown };
      }>;
    };
  } | null;
}

const HEX_REGEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const PX_REGEX = /^\d+(?:\.\d+)?px$/i;

export const noHardcodedStyleValuesRule: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow hardcoded hex colors, pixel literals, and Tailwind utility classes; enforce @spinnaker/tokens.',
      recommended: true,
    },
    fixable: 'code',
    schema: [],
    messages: {
      tailwindClass:
        'Disallowed Tailwind utility classes "{{classes}}". Replace with semantic token props ({{suggestion}}).',
      hardcodedStyle:
        'Hardcoded style value "{{value}}" on "{{prop}}". Replace with semantic token "{{token}}".',
    },
  },
  create(context) {
    return {
      JSXAttribute(rawNode: unknown) {
        const attr = rawNode as JsxAttributeNode;
        const name = attr.name?.name;
        if (name === 'className' && attr.value?.type === 'Literal') {
          const rawClass = typeof attr.value.value === 'string' ? attr.value.value : '';
          const hits = rawClass.split(/\s+/).filter(Boolean).filter(isTailwindUtilityClass);
          if (hits.length === 0) return;

          const mapped = mapTailwindClassList(rawClass);
          const props: string[] = [];
          if (mapped.padding) props.push(`padding="${mapped.padding}"`);
          if (mapped.paddingX) props.push(`paddingX="${mapped.paddingX}"`);
          if (mapped.paddingY) props.push(`paddingY="${mapped.paddingY}"`);
          if (mapped.gap) props.push(`gap="${mapped.gap}"`);
          if (mapped.backgroundColor) props.push(`backgroundColor="${mapped.backgroundColor}"`);
          if (mapped.radius) props.push(`radius="${mapped.radius}"`);
          if (mapped.keyline) props.push(`keyline="${mapped.keyline}"`);
          if (props.length === 0) props.push('padding="space.200"');

          context.report({
            node: attr as unknown as Rule.Node,
            messageId: 'tailwindClass',
            data: { classes: hits.join(' '), suggestion: props.join(' ') },
            fix(fixer) {
              return fixer.replaceText(attr as unknown as Rule.Node, props.join(' '));
            },
          });
          return;
        }

        if (
          name === 'style' &&
          attr.value?.type === 'JSXExpressionContainer' &&
          attr.value.expression?.type === 'ObjectExpression'
        ) {
          const properties = attr.value.expression.properties ?? [];
          const mappedProps: string[] = [];
          let firstViolation: { prop: string; value: string; token: string } | null = null;

          for (const prop of properties) {
            if (prop.type !== 'Property') continue;
            const keyName = prop.key?.name ?? prop.key?.value ?? '';
            const val = prop.value?.value;
            if (typeof val === 'string' && HEX_REGEX.test(val)) {
              const role = keyName.toLowerCase().includes('background') ? 'surface' : 'text';
              const suggestion = suggestColorTokenForCss(val, role);
              firstViolation ??= { prop: keyName, value: val, token: suggestion.token };
              if (role === 'surface') {
                mappedProps.push(`backgroundColor="${suggestion.token}"`);
              } else {
                mappedProps.push(`color="${suggestion.token}"`);
              }
            } else if (
              (typeof val === 'string' && PX_REGEX.test(val)) ||
              (typeof val === 'number' && /padding|gap|margin|radius/i.test(keyName))
            ) {
              const token = suggestSpacingTokenForCss(val);
              firstViolation ??= { prop: keyName, value: String(val), token };
              if (keyName === 'padding') mappedProps.push(`padding="${token}"`);
              if (keyName === 'gap') mappedProps.push(`gap="${token}"`);
            }
          }

          if (firstViolation) {
            context.report({
              node: attr as unknown as Rule.Node,
              messageId: 'hardcodedStyle',
              data: firstViolation,
              fix(fixer) {
                return fixer.replaceText(
                  attr as unknown as Rule.Node,
                  mappedProps.length > 0 ? mappedProps.join(' ') : 'padding="space.200"',
                );
              },
            });
          }
        }
      },
    };
  },
};
