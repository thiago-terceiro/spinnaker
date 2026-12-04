import type { Rule } from 'eslint';

interface JsxIdentifierNode {
  type: 'JSXIdentifier';
  name: string;
  range?: [number, number];
}

interface JsxAttributeNode {
  type: 'JSXAttribute';
  name?: { type?: string; name?: string };
  value?: { type?: string; value?: unknown } | null;
}

interface JsxElementNode {
  type: 'JSXElement';
  openingElement: {
    name: JsxIdentifierNode | { type: string };
    attributes?: JsxAttributeNode[];
  };
  closingElement?: {
    name: JsxIdentifierNode | { type: string };
  } | null;
}

const RAW_TAG_REPLACEMENTS: Record<string, string> = {
  div: 'Box',
  span: 'Text',
  button: 'Button',
};

function getReplacementTag(rawTag: string, attributes: JsxAttributeNode[]): string {
  if (rawTag === 'button') return 'Button';
  const classAttr = attributes.find((a) => a.name?.name === 'className');
  const classVal =
    classAttr?.value?.type === 'Literal' && typeof classAttr.value.value === 'string'
      ? classAttr.value.value
      : '';
  const tokens = classVal.split(/\s+/);
  if (rawTag === 'span') {
    return tokens.includes('flex') || tokens.includes('inline-flex') ? 'Inline' : 'Text';
  }
  if (tokens.includes('flex-col')) return 'Stack';
  if (tokens.includes('flex') || tokens.includes('inline-flex')) return 'Inline';
  return RAW_TAG_REPLACEMENTS[rawTag] ?? 'Box';
}

export const noRawDomPrimitivesRule: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow raw <div>, <span>, and <button> elements in Spinnaker product views; use @spinnaker/ui primitives.',
      recommended: true,
    },
    fixable: 'code',
    schema: [],
    messages: {
      rawDom:
        'Raw HTML element <{{tag}}> is disallowed in product views. Use <{{replacement}}> from @spinnaker/ui.',
    },
  },
  create(context) {
    return {
      JSXElement(rawNode: unknown) {
        const node = rawNode as JsxElementNode;
        const openingName = node.openingElement.name;
        if (openingName.type !== 'JSXIdentifier' || !('name' in openingName)) return;

        const tag = openingName.name;
        if (!(tag in RAW_TAG_REPLACEMENTS)) return;

        const attributes = node.openingElement.attributes ?? [];
        const replacement = getReplacementTag(tag, attributes);

        context.report({
          node: node.openingElement as unknown as Rule.Node,
          messageId: 'rawDom',
          data: { tag, replacement },
          fix(fixer) {
            const fixes: Rule.Fix[] = [];
            const extra = replacement === 'Text' ? ' as="span"' : '';
            fixes.push(
              fixer.replaceText(openingName as unknown as Rule.Node, `${replacement}${extra}`),
            );
            if (node.closingElement && node.closingElement.name.type === 'JSXIdentifier') {
              fixes.push(
                fixer.replaceText(node.closingElement.name as unknown as Rule.Node, replacement),
              );
            }
            return fixes;
          },
        });
      },
    };
  },
};
