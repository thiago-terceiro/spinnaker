import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import {
  executeGetComponentContract,
  executeListComponents,
  executeResolveThemeTokens,
  executeVerifyUiSnippet,
  getComponentContractInputSchema,
  listComponentsInputSchema,
  resolveThemeTokensInputSchema,
  verifyUiSnippetInputSchema,
} from './tools.js';

export function createSpinnakerMcpServer(): McpServer {
  const server = new McpServer({
    name: 'spinnaker-design-system',
    version: '1.0.0',
  });

  server.tool(
    'spinnaker_list_components',
    'Returns a compact, token-efficient manifest of available @spinnaker/ui components and when to use each.',
    listComponentsInputSchema.shape,
    async (args) => {
      const result = executeListComponents(listComponentsInputSchema.parse(args));
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'spinnaker_get_component_contract',
    'Returns exact TypeScript prop schema, accessibility invariants, and canonical Markdoc examples for a component.',
    getComponentContractInputSchema.shape,
    async (args) => {
      const result = executeGetComponentContract(getComponentContractInputSchema.parse(args));
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'spinnaker_resolve_theme_tokens',
    'Resolves semantic token aliases across modern-ledger, classic-compat, and merchant-checkout themes.',
    resolveThemeTokensInputSchema.shape,
    async (args) => {
      const result = executeResolveThemeTokens(resolveThemeTokensInputSchema.parse(args));
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    'spinnaker_verify_ui_snippet',
    'Runs @spinnaker/eslint-plugin AST verifier against JSX and returns blocking diagnostics plus autofixed TSX.',
    verifyUiSnippetInputSchema.shape,
    async (args) => {
      const result = executeVerifyUiSnippet(verifyUiSnippetInputSchema.parse(args));
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  return server;
}
