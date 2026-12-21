import { describe, expect, it } from 'vitest';
import { createSpinnakerMcpServer, SpinnakerMcpBrowserClient } from '../index.js';

describe('@spinnaker/mcp-server', () => {
  it('lists all 4 focused MCP tools', async () => {
    const client = new SpinnakerMcpBrowserClient();
    const res = await client.listTools();
    expect(res.error).toBeUndefined();
    const names = res.result?.structuredContent.tools.map((t) => t.name);
    expect(names).toEqual([
      'spinnaker_list_components',
      'spinnaker_get_component_contract',
      'spinnaker_resolve_theme_tokens',
      'spinnaker_verify_ui_snippet',
    ]);
  });

  it('executes spinnaker_list_components and spinnaker_get_component_contract', async () => {
    const client = new SpinnakerMcpBrowserClient();
    const manifest = await client.callTool<{ count: number }>('spinnaker_list_components', {
      category: 'financial',
    });
    expect(manifest.result?.structuredContent.count).toBe(3);

    const contract = await client.callTool<{
      name: string;
      accessibilityInvariants: string[];
      markdocAst: { type: string };
    }>('spinnaker_get_component_contract', { componentName: 'MetricCard' });
    expect(contract.result?.structuredContent.name).toBe('MetricCard');
    expect(contract.result?.structuredContent.accessibilityInvariants.length).toBeGreaterThan(0);
    expect(contract.result?.structuredContent.markdocAst.type).toBe('document');
  });

  it('resolves theme tokens and runs AST hard-steer verification cleanly', async () => {
    const client = new SpinnakerMcpBrowserClient();

    const tokensRes = await client.callTool<{
      theme: string;
      colors: Record<string, string>;
    }>('spinnaker_resolve_theme_tokens', {
      theme: 'classic-compat',
      category: 'color',
    });
    expect(tokensRes.result?.structuredContent.theme).toBe('classic-compat');
    expect(tokensRes.result?.structuredContent.colors['surface.primary']).toBe('#fcfbf8');

    const verifyRes = await client.callTool<{
      passed: boolean;
      filePath: string;
      autofixedCode: string;
      safeAutofixedCode: string;
      safeFixCount: number;
      reviewRequiredCount: number;
      diagnostics: Array<{
        id: string;
        ruleId: string;
        filePath: string;
        fixable: boolean;
        fixSafety: string;
      }>;
    }>('spinnaker_verify_ui_snippet', {
      jsxCode: "<div style={{ color: '#635bff' }}>129.99</div>",
      filePath: 'InvoiceRow.tsx',
    });
    expect(verifyRes.result?.structuredContent.passed).toBe(false);
    expect(verifyRes.result?.structuredContent.filePath).toBe('InvoiceRow.tsx');
    expect(verifyRes.result?.structuredContent.autofixedCode).toContain('<Box');
    expect(verifyRes.result?.structuredContent.autofixedCode).toContain('currencyAmount(12999');
    expect(verifyRes.result?.structuredContent.safeAutofixedCode).toBe(
      "<div style={{ color: '#635bff' }}>129.99</div>",
    );
    expect(verifyRes.result?.structuredContent.safeAutofixedCode).not.toContain('EUR');
    expect(verifyRes.result?.structuredContent.safeFixCount).toBe(0);
    expect(verifyRes.result?.structuredContent.reviewRequiredCount).toBe(3);
    expect(verifyRes.result?.structuredContent.diagnostics[0]).toMatchObject({
      filePath: 'InvoiceRow.tsx',
      fixable: true,
    });

    const mixedRes = await client.callTool<{
      passed: boolean;
      safeAutofixedCode: string;
      safeFixCount: number;
      reviewRequiredCount: number;
    }>('spinnaker_verify_ui_snippet', {
      jsxCode:
        "<div style={{ padding: '16px', backgroundColor: '#ffffff' }}><Text>129.99</Text></div>",
      filePath: 'MixedCard.tsx',
    });
    expect(mixedRes.result?.structuredContent.passed).toBe(false);
    expect(mixedRes.result?.structuredContent.safeFixCount).toBe(3);
    expect(mixedRes.result?.structuredContent.reviewRequiredCount).toBe(1);
    expect(mixedRes.result?.structuredContent.safeAutofixedCode).toBe(
      '<Box padding="space.400" backgroundColor="surface.primary"><Text>129.99</Text></Box>',
    );
  });

  it('returns structured JSON-RPC errors on unknown components or empty inputs and instantiates McpServer', async () => {
    const client = new SpinnakerMcpBrowserClient();
    const badComponent = await client.callTool('spinnaker_get_component_contract', {
      componentName: 'BlurpleWidget',
    });
    expect(badComponent.error?.code).toBe(-32602);
    expect(badComponent.error?.message).toContain('Unknown component');

    const badVerify = await client.callTool('spinnaker_verify_ui_snippet', { jsxCode: '' });
    expect(badVerify.error?.code).toBe(-32602);

    const server = createSpinnakerMcpServer();
    expect(server).toBeDefined();
  });
});
