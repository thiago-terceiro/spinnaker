import {
  COMPONENT_CONTRACTS,
  MONOLITHIC_PROMPT_TOKENS,
  PROGRESSIVE_SKILL_TREE,
  SpinnakerMcpBrowserClient,
  type SpinnakerToolName,
} from '@spinnaker/mcp-server/browser';
import { Badge, Box, Button, Inline, Stack, Text } from '@spinnaker/ui';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useI18n } from '../i18n/I18nContext.js';

const DEFAULT_ARGS_BY_TOOL: Record<SpinnakerToolName, string> = {
  spinnaker_list_components: JSON.stringify({ category: 'all' }, null, 2),
  spinnaker_get_component_contract: JSON.stringify({ componentName: 'MetricCard' }, null, 2),
  spinnaker_resolve_theme_tokens: JSON.stringify(
    { theme: 'merchant-checkout', category: 'color' },
    null,
    2,
  ),
  spinnaker_verify_ui_snippet: JSON.stringify(
    { jsxCode: "<div style={{ color: '#635bff' }}>129.99</div>" },
    null,
    2,
  ),
};

export function McpSkillExplorerTab() {
  const { t } = useI18n();
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>(['router', 'data-a11y']);
  const [selectedComponent, setSelectedComponent] = useState<string>('MetricCard');
  const [selectedTool, setSelectedTool] = useState<SpinnakerToolName>(
    'spinnaker_get_component_contract',
  );
  const [toolArgsJson, setToolArgsJson] = useState<string>(
    DEFAULT_ARGS_BY_TOOL.spinnaker_get_component_contract,
  );
  const [rpcOutput, setRpcOutput] = useState<string>('');
  const [rpcTelemetry, setRpcTelemetry] = useState<{
    durationMs: number;
    requestTokens: number;
    responseTokens: number;
  } | null>(null);

  const client = useMemo(() => new SpinnakerMcpBrowserClient(), []);

  const loadedTokens = PROGRESSIVE_SKILL_TREE.filter((node) =>
    selectedSkillIds.includes(node.id),
  ).reduce((sum, node) => sum + node.tokens, 0);

  const savingsPct = Math.round(
    ((MONOLITHIC_PROMPT_TOKENS - loadedTokens) / MONOLITHIC_PROMPT_TOKENS) * 100,
  );

  const toggleSkill = (id: string) => {
    setSelectedSkillIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const runTool = useCallback(
    async (toolName: SpinnakerToolName, rawArgs: string) => {
      try {
        const parsed = rawArgs.trim() ? (JSON.parse(rawArgs) as Record<string, unknown>) : {};
        const res = await client.callTool(toolName, parsed);
        setRpcTelemetry(res.telemetry);
        setRpcOutput(JSON.stringify(res, null, 2));
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Invalid JSON arguments';
        setRpcOutput(JSON.stringify({ jsonrpc: '2.0', error: { code: -32700, message } }, null, 2));
      }
    },
    [client],
  );

  useEffect(() => {
    void runTool(
      'spinnaker_get_component_contract',
      DEFAULT_ARGS_BY_TOOL.spinnaker_get_component_contract,
    );
  }, [runTool]);

  const contract = COMPONENT_CONTRACTS[selectedComponent] ?? COMPONENT_CONTRACTS.MetricCard;

  return (
    <Stack gap="space.400">
      <Box
        padding="space.400"
        backgroundColor="surface.primary"
        keyline="default"
        radius="radius.md"
      >
        <Stack gap="space.300">
          <Inline alignX="between" alignY="center">
            <Text as="h2" variant="heading" color="text.primary">
              {t('tab4Heading')}
            </Text>
            <Badge status="succeeded">{`Progressive Savings: ${savingsPct}% (${loadedTokens} vs ${MONOLITHIC_PROMPT_TOKENS} tok)`}</Badge>
          </Inline>

          <Text as="h3" variant="subheading" color="text.primary">
            {t('tab4SkillTreeTitle')}
          </Text>

          <div className="wb-grid-4">
            {PROGRESSIVE_SKILL_TREE.map((node) => {
              const active = selectedSkillIds.includes(node.id);
              return (
                <Box
                  key={node.id}
                  padding="space.300"
                  backgroundColor={active ? 'surface.accentSubtle' : 'surface.secondary'}
                  keyline={active ? 'accent' : 'default'}
                  radius="radius.md"
                >
                  <Stack gap="space.150">
                    <Inline alignX="between" alignY="center">
                      <Badge status={active ? 'refunded' : 'neutral'}>{`${node.tokens} tok`}</Badge>
                      <Button
                        variant={active ? 'primary' : 'secondary'}
                        onClick={() => toggleSkill(node.id)}
                        aria-pressed={active}
                        aria-label={`${active ? 'Loaded' : 'Load'}: ${node.path}`}
                      >
                        {active ? 'Loaded' : 'Load'}
                      </Button>
                    </Inline>
                    <Text variant="mono" color="text.primary">
                      {node.path}
                    </Text>
                    <Text variant="caption" color="text.muted">
                      {node.summary}
                    </Text>
                  </Stack>
                </Box>
              );
            })}
          </div>
        </Stack>
      </Box>

      <div className="wb-grid-2">
        {/* Left: Markdoc AST & Component Contract Inspector */}
        <Box
          padding="space.400"
          backgroundColor="surface.primary"
          keyline="default"
          radius="radius.md"
        >
          <Stack gap="space.300">
            <Inline alignX="between" alignY="end" gap="space.200">
              <Text as="h3" variant="subheading" color="text.primary">
                {t('tab4MarkdocTitle')}
              </Text>
              <Stack gap="space.100">
                <Text
                  as="label"
                  htmlFor="markdoc-component-select"
                  variant="caption"
                  color="text.muted"
                >
                  Component
                </Text>
                <select
                  id="markdoc-component-select"
                  className="wb-select"
                  value={selectedComponent}
                  onChange={(e) => setSelectedComponent(e.target.value)}
                >
                  {Object.keys(COMPONENT_CONTRACTS).map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </Stack>
            </Inline>

            {contract ? (
              <Stack gap="space.200">
                <Text variant="body" color="text.secondary">
                  {contract.summary}
                </Text>
                <Text variant="caption" color="text.muted">
                  Markdoc Source
                </Text>
                <pre className="wb-code-block">
                  <code>{contract.markdocSource}</code>
                </pre>
                <Text variant="caption" color="text.muted">
                  Parsed Markdoc AST
                </Text>
                <pre className="wb-code-block">
                  <code>{JSON.stringify(contract.markdocAst, null, 2)}</code>
                </pre>
              </Stack>
            ) : null}
          </Stack>
        </Box>

        {/* Right: Live Browser MCP JSON-RPC 2.0 Playground */}
        <Box
          padding="space.400"
          backgroundColor="surface.primary"
          keyline="default"
          radius="radius.md"
        >
          <Stack gap="space.300">
            <Inline alignX="between" alignY="center">
              <Text as="h3" variant="subheading" color="text.primary">
                {t('tab4PlaygroundTitle')}
              </Text>
              {rpcTelemetry ? (
                <Badge status="succeeded">
                  {`${rpcTelemetry.durationMs}ms · req ${rpcTelemetry.requestTokens}t / res ${rpcTelemetry.responseTokens}t`}
                </Badge>
              ) : null}
            </Inline>

            <Inline alignX="between" alignY="end" gap="space.200">
              <Stack gap="space.100">
                <Text as="label" htmlFor="mcp-tool-select" variant="caption" color="text.muted">
                  MCP Tool
                </Text>
                <select
                  id="mcp-tool-select"
                  className="wb-select"
                  value={selectedTool}
                  onChange={(e) => {
                    const nextTool = e.target.value as SpinnakerToolName;
                    setSelectedTool(nextTool);
                    const nextArgs = DEFAULT_ARGS_BY_TOOL[nextTool];
                    setToolArgsJson(nextArgs);
                    void runTool(nextTool, nextArgs);
                  }}
                >
                  {(Object.keys(DEFAULT_ARGS_BY_TOOL) as SpinnakerToolName[]).map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </Stack>

              <Button variant="primary" onClick={() => void runTool(selectedTool, toolArgsJson)}>
                {t('tab4ExecuteTool')}
              </Button>
            </Inline>

            <Stack gap="space.100">
              <Text as="label" htmlFor="mcp-args-textarea" variant="caption" color="text.muted">
                JSON-RPC params.arguments
              </Text>
              <textarea
                id="mcp-args-textarea"
                className="wb-textarea"
                value={toolArgsJson}
                onChange={(e) => setToolArgsJson(e.target.value)}
              />
            </Stack>

            <Stack gap="space.100">
              <Text variant="caption" color="text.muted">
                JSON-RPC 2.0 Response
              </Text>
              <section aria-label="MCP JSON-RPC response">
                <pre className="wb-code-block">
                  <code>{rpcOutput}</code>
                </pre>
              </section>
            </Stack>
          </Stack>
        </Box>
      </div>
    </Stack>
  );
}
