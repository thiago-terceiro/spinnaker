import {
  COMPONENT_CONTRACTS,
  estimateTokenCount,
  MONOLITHIC_PROMPT_TOKENS,
  PROGRESSIVE_SKILL_TREE,
} from './contracts.js';
import {
  executeGetComponentContract,
  executeListComponents,
  executeResolveThemeTokens,
  executeVerifyUiSnippet,
  getComponentContractInputSchema,
  listComponentsInputSchema,
  resolveThemeTokensInputSchema,
  type SpinnakerToolName,
  verifyUiSnippetInputSchema,
} from './tools.js';

export interface McpJsonRpcRequest {
  jsonrpc: '2.0';
  id: number | string;
  method: 'tools/list' | 'tools/call';
  params?: {
    name?: SpinnakerToolName;
    arguments?: Record<string, unknown>;
  };
}

export interface McpJsonRpcResponse<T = unknown> {
  jsonrpc: '2.0';
  id: number | string;
  result?: {
    content: Array<{ type: 'text'; text: string }>;
    structuredContent: T;
  };
  error?: {
    code: number;
    message: string;
  };
  telemetry: {
    durationMs: number;
    requestTokens: number;
    responseTokens: number;
  };
}

export const SPINNAKER_MCP_TOOL_MANIFEST = [
  {
    name: 'spinnaker_list_components' as const,
    description:
      'Returns a compact, token-efficient manifest of @spinnaker/ui components and when to use each.',
    inputSchema: {
      type: 'object',
      properties: {
        category: {
          type: 'string',
          enum: ['all', 'layout', 'financial', 'overlay', 'theming'],
        },
      },
    },
  },
  {
    name: 'spinnaker_get_component_contract' as const,
    description:
      'Returns exact TypeScript prop schema, WCAG AAA invariants, and canonical Markdoc AST + TSX example.',
    inputSchema: {
      type: 'object',
      properties: {
        componentName: { type: 'string' },
      },
      required: ['componentName'],
    },
  },
  {
    name: 'spinnaker_resolve_theme_tokens' as const,
    description:
      'Resolves semantic tokens and CSS variables for modern-ledger, classic-compat, and merchant-checkout.',
    inputSchema: {
      type: 'object',
      properties: {
        theme: {
          type: 'string',
          enum: ['modern-ledger', 'classic-compat', 'merchant-checkout'],
        },
        category: {
          type: 'string',
          enum: ['color', 'spacing', 'typography', 'radius', 'elevation', 'keyline', 'width'],
        },
      },
      required: ['theme'],
    },
  },
  {
    name: 'spinnaker_verify_ui_snippet' as const,
    description:
      'Runs @spinnaker/eslint-plugin AST hard-steer verifier against JSX and returns diagnostics with fixSafety metadata plus safe and full autofixed TSX.',
    inputSchema: {
      type: 'object',
      properties: {
        jsxCode: { type: 'string' },
        filePath: { type: 'string' },
      },
      required: ['jsxCode'],
    },
  },
];

export class SpinnakerMcpBrowserClient {
  private requestSeq = 1;

  async listTools(): Promise<McpJsonRpcResponse<{ tools: typeof SPINNAKER_MCP_TOOL_MANIFEST }>> {
    const id = this.requestSeq++;
    const req: McpJsonRpcRequest = { jsonrpc: '2.0', id, method: 'tools/list' };
    const t0 = performance.now();
    const structured = { tools: SPINNAKER_MCP_TOOL_MANIFEST };
    const text = JSON.stringify(structured, null, 2);
    const t1 = performance.now();

    return {
      jsonrpc: '2.0',
      id,
      result: {
        content: [{ type: 'text', text }],
        structuredContent: structured,
      },
      telemetry: {
        durationMs: Number(Math.max(0.1, t1 - t0).toFixed(2)),
        requestTokens: estimateTokenCount(req),
        responseTokens: estimateTokenCount(text),
      },
    };
  }

  async callTool<T = unknown>(
    name: SpinnakerToolName,
    args: Record<string, unknown> = {},
  ): Promise<McpJsonRpcResponse<T>> {
    const id = this.requestSeq++;
    const req: McpJsonRpcRequest = {
      jsonrpc: '2.0',
      id,
      method: 'tools/call',
      params: { name, arguments: args },
    };
    const t0 = performance.now();

    try {
      let structured: unknown;
      switch (name) {
        case 'spinnaker_list_components': {
          const parsed = listComponentsInputSchema.parse(args);
          structured = executeListComponents(parsed);
          break;
        }
        case 'spinnaker_get_component_contract': {
          const parsed = getComponentContractInputSchema.parse(args);
          structured = executeGetComponentContract(parsed);
          break;
        }
        case 'spinnaker_resolve_theme_tokens': {
          const parsed = resolveThemeTokensInputSchema.parse(args);
          structured = executeResolveThemeTokens(parsed);
          break;
        }
        case 'spinnaker_verify_ui_snippet': {
          const parsed = verifyUiSnippetInputSchema.parse(args);
          structured = executeVerifyUiSnippet(parsed);
          break;
        }
      }

      const text = JSON.stringify(structured, null, 2);
      const t1 = performance.now();

      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text }],
          structuredContent: structured as T,
        },
        telemetry: {
          durationMs: Number(Math.max(0.1, t1 - t0).toFixed(2)),
          requestTokens: estimateTokenCount(req),
          responseTokens: estimateTokenCount(text),
        },
      };
    } catch (error) {
      const t1 = performance.now();
      const message = error instanceof Error ? error.message : 'MCP tool execution failed';
      return {
        jsonrpc: '2.0',
        id,
        error: {
          code: -32602,
          message,
        },
        telemetry: {
          durationMs: Number(Math.max(0.1, t1 - t0).toFixed(2)),
          requestTokens: estimateTokenCount(req),
          responseTokens: estimateTokenCount(message),
        },
      };
    }
  }
}

export {
  COMPONENT_CONTRACTS,
  estimateTokenCount,
  MONOLITHIC_PROMPT_TOKENS,
  PROGRESSIVE_SKILL_TREE,
  type SpinnakerToolName,
};
