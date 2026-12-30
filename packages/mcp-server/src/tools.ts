import { verifyUiSnippet } from '@spinnaker/eslint-plugin/browser';
import { resolveThemeTokens, type SpinnakerThemeName, type TokenCategory } from '@spinnaker/tokens';
import { z } from 'zod';
import { COMPONENT_CONTRACTS, type ComponentCategory } from './contracts.js';

export const listComponentsInputSchema = z.object({
  category: z.enum(['all', 'layout', 'financial', 'overlay', 'theming']).optional().default('all'),
});

export const getComponentContractInputSchema = z.object({
  componentName: z.string().min(1, 'componentName is required'),
});

export const resolveThemeTokensInputSchema = z.object({
  theme: z.enum(['modern-ledger', 'classic-compat', 'merchant-checkout']),
  category: z
    .enum(['color', 'spacing', 'typography', 'radius', 'elevation', 'keyline', 'width'])
    .optional(),
});

export const verifyUiSnippetInputSchema = z.object({
  jsxCode: z.string().min(1, 'jsxCode is required'),
  filePath: z.string().min(1).optional(),
});

export type SpinnakerToolName =
  | 'spinnaker_list_components'
  | 'spinnaker_get_component_contract'
  | 'spinnaker_resolve_theme_tokens'
  | 'spinnaker_verify_ui_snippet';

export function executeListComponents(input: z.infer<typeof listComponentsInputSchema>) {
  const filterCategory = input.category as 'all' | ComponentCategory;
  const items = Object.values(COMPONENT_CONTRACTS)
    .filter((c) => filterCategory === 'all' || c.category === filterCategory)
    .map((c) => ({
      name: c.name,
      category: c.category,
      summary: c.summary,
      whenToUse: c.whenToUse,
    }));
  return {
    count: items.length,
    components: items,
  };
}

export function executeGetComponentContract(
  input: z.infer<typeof getComponentContractInputSchema>,
) {
  const exact = COMPONENT_CONTRACTS[input.componentName];
  if (!exact) {
    const available = Object.keys(COMPONENT_CONTRACTS);
    throw new Error(
      `Unknown component "${input.componentName}". Available components: ${available.join(', ')}`,
    );
  }
  return exact;
}

export function executeResolveThemeTokens(input: z.infer<typeof resolveThemeTokensInputSchema>) {
  return resolveThemeTokens(
    input.theme as SpinnakerThemeName,
    input.category as TokenCategory | undefined,
  );
}

export function executeVerifyUiSnippet(input: z.infer<typeof verifyUiSnippetInputSchema>) {
  return verifyUiSnippet(input.jsxCode, { filePath: input.filePath });
}
