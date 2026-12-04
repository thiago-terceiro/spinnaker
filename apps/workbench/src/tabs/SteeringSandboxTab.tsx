import { verifyUiSnippet } from '@spinnaker/eslint-plugin/browser';
import { SpinnakerMcpBrowserClient } from '@spinnaker/mcp-server/browser';
import {
  ActionModal,
  Badge,
  Box,
  Button,
  FilterBar,
  Inline,
  MetricCard,
  Stack,
  Text,
  TransactionTable,
} from '@spinnaker/ui';
import { useEffect, useMemo, useState } from 'react';
import {
  DISPUTED_EXPOSURE_KPI,
  EUROPEAN_TRANSACTIONS,
  NET_VOLUME_KPI,
  Q4_KPI_SPARKLINE,
  STEERING_SCENARIOS,
} from '../data/fintechData.js';
import { useI18n } from '../i18n/I18nContext.js';

export function SteeringSandboxTab() {
  const { t, intlLocale } = useI18n();
  const [scenarioId, setScenarioId] = useState(STEERING_SCENARIOS[0]?.id ?? 'radar-fraud-triage');
  const [mcpContractJson, setMcpContractJson] = useState<string>('Loading contract...');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const scenario = STEERING_SCENARIOS.find((s) => s.id === scenarioId) ?? STEERING_SCENARIOS[0];

  const mcpClient = useMemo(() => new SpinnakerMcpBrowserClient(), []);

  const fetchContract = async (targetComponent: string) => {
    const res = await mcpClient.callTool('spinnaker_get_component_contract', {
      componentName: targetComponent,
    });
    const payload = res.result?.structuredContent as
      | { name: string; props: unknown[]; accessibilityInvariants: string[] }
      | undefined;
    if (payload) {
      setMcpContractJson(
        JSON.stringify(
          {
            component: payload.name,
            propCount: payload.props.length,
            accessibilityInvariants: payload.accessibilityInvariants,
            telemetry: res.telemetry,
          },
          null,
          2,
        ),
      );
    }
  };

  useEffect(() => {
    if (!scenario) return;
    let active = true;
    void mcpClient
      .callTool('spinnaker_get_component_contract', {
        componentName: scenario.targetComponent,
      })
      .then((res) => {
        if (!active) return;
        const payload = res.result?.structuredContent as
          | { name: string; props: unknown[]; accessibilityInvariants: string[] }
          | undefined;
        if (payload) {
          setMcpContractJson(
            JSON.stringify(
              {
                component: payload.name,
                propCount: payload.props.length,
                accessibilityInvariants: payload.accessibilityInvariants,
                telemetry: res.telemetry,
              },
              null,
              2,
            ),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [mcpClient, scenario]);

  const lintResult = useMemo(() => {
    if (!scenario) return null;
    return verifyUiSnippet(scenario.steeredDraftBeforeLint);
  }, [scenario]);

  if (!scenario || !lintResult) return null;

  const savingsPct = Math.round(
    ((scenario.monolithicTokens - scenario.loadedSkillTokens) / scenario.monolithicTokens) * 100,
  );

  const filteredTxs = EUROPEAN_TRANSACTIONS.filter(
    (tx) => statusFilter === 'all' || tx.status === statusFilter,
  );

  return (
    <Stack gap="space.400">
      <Box
        padding="space.400"
        backgroundColor="surface.primary"
        keyline="default"
        radius="radius.md"
      >
        <Stack gap="space.300">
          <Text as="h2" variant="heading" color="text.primary">
            {t('tab1Heading')}
          </Text>
          <Inline alignX="between" alignY="end" gap="space.300">
            <Stack gap="space.100">
              <Text as="label" htmlFor="scenario-select" variant="caption" color="text.muted">
                {t('tab1PromptLabel')}
              </Text>
              <select
                id="scenario-select"
                className="wb-select"
                value={scenario.id}
                onChange={(e) => {
                  setScenarioId(e.target.value);
                  setStatusFilter('all');
                }}
              >
                {STEERING_SCENARIOS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.prompt}
                  </option>
                ))}
              </select>
            </Stack>

            <Inline gap="space.200">
              <Button
                variant="primary"
                onClick={() => void fetchContract(scenario.targetComponent)}
              >
                {t('tab1RunPipeline')}
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setScenarioId(STEERING_SCENARIOS[0]?.id ?? 'radar-fraud-triage');
                  setStatusFilter('all');
                  void fetchContract(STEERING_SCENARIOS[0]?.targetComponent ?? 'ActionModal');
                }}
              >
                {t('tab1ResetPipeline')}
              </Button>
            </Inline>
          </Inline>
        </Stack>
      </Box>

      <div className="wb-grid-2">
        {/* Left: Unsteered Baseline */}
        <Box
          as="section"
          aria-label={t('tab1BaselineTitle')}
          padding="space.400"
          backgroundColor="surface.primary"
          keyline="danger"
          radius="radius.md"
        >
          <Stack gap="space.300">
            <Inline alignX="between" alignY="center">
              <Text as="h3" variant="subheading" color="text.danger">
                {t('tab1BaselineTitle')}
              </Text>
              <Badge status="flagged">4 Blockers</Badge>
            </Inline>

            <Text variant="body" color="text.secondary">
              {t('tab1BaselineSummary')}
            </Text>

            <div className="wb-slop-preview-box">
              <Stack gap="space.200">
                <Inline alignX="between" alignY="center">
                  <Text variant="caption" color="text.danger">
                    Simulated Unsteered Output (Annotated for AAA legibility)
                  </Text>
                  <Badge status="disputed">Unverified</Badge>
                </Inline>
                <Text variant="mono" color="text.primary">
                  #635bff · 142.85 · div/span soup · no ARIA trap
                </Text>
              </Stack>
            </div>

            <pre className="wb-code-block">
              <code>{scenario.unsteeredCode}</code>
            </pre>

            <Stack gap="space.150">
              <Text as="h4" variant="caption" color="text.danger">
                {t('tab1DefectsHeading')}
              </Text>
              {scenario.baselineDefects.map((defect) => (
                <Box
                  key={defect}
                  padding="space.200"
                  backgroundColor="surface.dangerSubtle"
                  radius="radius.sm"
                >
                  <Text variant="caption" color="text.danger">
                    • {defect}
                  </Text>
                </Box>
              ))}
            </Stack>
          </Stack>
        </Box>

        {/* Right: Spinnaker Deterministic Pipeline */}
        <Box
          as="section"
          aria-label={t('tab1SteeredTitle')}
          padding="space.400"
          backgroundColor="surface.primary"
          keyline="accent"
          radius="radius.md"
        >
          <Stack gap="space.300">
            <Inline alignX="between" alignY="center">
              <Text as="h3" variant="subheading" color="text.accent">
                {t('tab1SteeredTitle')}
              </Text>
              <Badge status="succeeded">WCAG AAA · 0 Errors</Badge>
            </Inline>

            {/* Step A */}
            <Box
              padding="space.300"
              backgroundColor="surface.secondary"
              keyline="default"
              radius="radius.md"
            >
              <Stack gap="space.100">
                <Text as="h4" variant="caption" color="text.primary">
                  {t('tab1StepATitle')}
                </Text>
                <Text variant="body" color="text.secondary">
                  {t('tab1StepASummary', {
                    loadedTokens: scenario.loadedSkillTokens,
                    monolithicTokens: scenario.monolithicTokens,
                    savingsPct,
                  })}
                </Text>
                <Inline gap="space.100">
                  {scenario.loadedSkills.map((sk) => (
                    <Badge key={sk} status="refunded">
                      {sk}
                    </Badge>
                  ))}
                </Inline>
              </Stack>
            </Box>

            {/* Step B */}
            <Box
              padding="space.300"
              backgroundColor="surface.secondary"
              keyline="default"
              radius="radius.md"
            >
              <Stack gap="space.150">
                <Text as="h4" variant="caption" color="text.primary">
                  {t('tab1StepBTitle')} ({scenario.targetComponent})
                </Text>
                <pre className="wb-code-block">
                  <code>{mcpContractJson}</code>
                </pre>
              </Stack>
            </Box>

            {/* Step C */}
            <Box
              padding="space.300"
              backgroundColor="surface.secondary"
              keyline="default"
              radius="radius.md"
            >
              <Stack gap="space.150">
                <Inline alignX="between" alignY="center">
                  <Text as="h4" variant="caption" color="text.primary">
                    {t('tab1StepCTitle')}
                  </Text>
                  <Badge status="succeeded">{`${lintResult.durationMs}ms`}</Badge>
                </Inline>
                <Text variant="body" color="text.secondary">
                  {t('tab1StepCSummary', {
                    count: lintResult.diagnostics.length,
                    durationMs: lintResult.durationMs,
                  })}
                </Text>
                <pre className="wb-code-block">
                  <code>{lintResult.autofixedCode}</code>
                </pre>
              </Stack>
            </Box>

            {/* Step D: Live Interactive Output */}
            <Stack gap="space.200">
              <Inline alignX="between" alignY="center">
                <Text as="h4" variant="caption" color="text.primary">
                  {t('tab1StepDTitle')}
                </Text>
                <Button variant="primary" onClick={() => setModalOpen(true)}>
                  {t('tab1InspectTrigger')}
                </Button>
              </Inline>

              <div className="wb-grid-2">
                <MetricCard
                  label="Net EUR Volume (Q4)"
                  value={NET_VOLUME_KPI.value}
                  delta={NET_VOLUME_KPI.delta}
                  sparkline={Q4_KPI_SPARKLINE}
                  locale={intlLocale}
                />
                <MetricCard
                  label="Disputed Exposure"
                  value={DISPUTED_EXPOSURE_KPI.value}
                  delta={DISPUTED_EXPOSURE_KPI.delta}
                  locale={intlLocale}
                />
              </div>

              <FilterBar
                groupLabel="Radar transaction status"
                options={[
                  { value: 'all', label: 'All' },
                  { value: 'succeeded', label: 'Succeeded' },
                  { value: 'disputed', label: 'Disputed' },
                  { value: 'flagged', label: 'Flagged' },
                ]}
                selectedValue={statusFilter}
                onSelect={setStatusFilter}
              />

              <TransactionTable
                transactions={filteredTxs.slice(0, 3)}
                locale={intlLocale}
                onInspectRow={() => setModalOpen(true)}
              />
            </Stack>
          </Stack>
        </Box>
      </div>

      <ActionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t('tab1ModalTitle')}
        description={t('tab1ModalDesc')}
        primaryAction={{
          label: t('tab1ModalConfirm'),
          variant: 'danger',
          onClick: () => setModalOpen(false),
        }}
        secondaryAction={{
          label: t('tab1ModalCancel'),
          onClick: () => setModalOpen(false),
        }}
      >
        <Box padding="space.300" backgroundColor="surface.secondary" radius="radius.md">
          <Stack gap="space.150">
            <Text variant="caption" color="text.muted">
              3DS2 Velocity · IP/BIN Mismatch · Risk 78/100
            </Text>
            <Text variant="mono" color="text.primary" tabular>
              tx_99482 · Atelier Lyon SAS · €429.00
            </Text>
          </Stack>
        </Box>
      </ActionModal>
    </Stack>
  );
}
