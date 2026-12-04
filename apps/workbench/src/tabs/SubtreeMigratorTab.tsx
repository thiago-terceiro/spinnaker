import { resolveThemeTokens } from '@spinnaker/tokens';
import { SpinnakerThemeProvider } from '@spinnaker/tokens/react';
import {
  Badge,
  Box,
  Button,
  basisPoints,
  currencyAmount,
  formatCurrency,
  Inline,
  MetricCard,
  Stack,
  Text,
} from '@spinnaker/ui';
import { useEffect, useState } from 'react';
import {
  LEGACY_BOOTSTRAP_SNIPPET,
  MIGRATED_SPINNAKER_SNIPPET,
  NET_VOLUME_KPI,
  Q4_KPI_SPARKLINE,
} from '../data/fintechData.js';
import { useI18n } from '../i18n/I18nContext.js';

const BLUEPRINT_NODES = [
  {
    id: 'hydrate',
    title: '1. Pre-Hydrate Context Node [Deterministic]',
    detail: 'Reads target AST, resolves classic-compat tokens, and loads subtree-theming.md.',
  },
  {
    id: 'refactor',
    title: '2. Refactor AST to Spinnaker Next [Agent Node]',
    detail:
      'Replaces Bootstrap panels, raw <div>/<button>, and €429.00 strings with @spinnaker/ui.',
  },
  {
    id: 'lint',
    title: '3. Sub-Second Lint & Typecheck [Deterministic]',
    detail: 'Executes @spinnaker/eslint-plugin (0 errors in 4.2ms) + tsc --noEmit strict check.',
  },
  {
    id: 'gate',
    title: '4. Viewport & A11y Gate [Deterministic]',
    detail: 'Verifies >= 44x44px hit targets, >= 7.0:1 contrast, and 390px mobile zero overflow.',
  },
] as const;

export function SubtreeMigratorTab() {
  const { t, intlLocale } = useI18n();
  const [blueprintStep, setBlueprintStep] = useState<number>(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    if (blueprintStep >= BLUEPRINT_NODES.length) {
      setRunning(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setBlueprintStep((prev) => prev + 1);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [running, blueprintStep]);

  const modernColors = resolveThemeTokens('modern-ledger', 'color').colors;
  const classicColors = resolveThemeTokens('classic-compat', 'color').colors;
  const checkoutColors = resolveThemeTokens('merchant-checkout', 'color').colors;

  const migrationComplete = blueprintStep >= BLUEPRINT_NODES.length;

  return (
    <Stack gap="space.400">
      <Box
        padding="space.400"
        backgroundColor="surface.primary"
        keyline="default"
        radius="radius.md"
      >
        <Stack gap="space.200">
          <Text as="h2" variant="heading" color="text.primary">
            {t('tab2Heading')}
          </Text>
          <Text variant="body" color="text.secondary">
            {t('tab2SubtreeSummary')}
          </Text>
        </Stack>
      </Box>

      {/* Outer modern-ledger shell with two isolated subtrees */}
      <SpinnakerThemeProvider mode="subtree" theme="modern-ledger" data-testid="theme-shell-modern">
        <Box
          padding="space.400"
          backgroundColor="surface.canvas"
          keyline="default"
          radius="radius.lg"
        >
          <Stack gap="space.400">
            <Inline alignX="between" alignY="center">
              <Text as="h3" variant="subheading" color="text.primary">
                {t('tab2OuterShellTitle')}
              </Text>
              <Inline gap="space.150">
                <Badge status="refunded">
                  {`accent.primary ${modernColors?.['accent.primary'] ?? ''}`}
                </Badge>
                <Badge status="succeeded">
                  {`surface.primary ${modernColors?.['surface.primary'] ?? ''}`}
                </Badge>
              </Inline>
            </Inline>

            <MetricCard
              label="Consolidated European Ledger (modern-ledger)"
              value={NET_VOLUME_KPI.value}
              delta={NET_VOLUME_KPI.delta}
              sparkline={Q4_KPI_SPARKLINE}
              locale={intlLocale}
            />

            <div className="wb-grid-2">
              {/* Subtree 1: classic-compat */}
              <SpinnakerThemeProvider
                mode="subtree"
                theme="classic-compat"
                data-testid="theme-subtree-classic"
              >
                <Box
                  padding="space.400"
                  backgroundColor="surface.primary"
                  keyline="strong"
                  radius="radius.md"
                >
                  <Stack gap="space.300">
                    <Inline alignX="between" alignY="center">
                      <Text as="h4" variant="subheading" color="text.primary">
                        {t('tab2LegacySubtreeTitle')}
                      </Text>
                      <Badge status="disputed">classic-compat</Badge>
                    </Inline>
                    <Text variant="caption" color="text.muted">
                      {`surface.primary ${classicColors?.['surface.primary'] ?? ''} · accent ${classicColors?.['accent.primary'] ?? ''}`}
                    </Text>
                    <Box
                      padding="space.300"
                      backgroundColor="surface.secondary"
                      keyline="default"
                      radius="radius.sm"
                    >
                      <Stack gap="space.150">
                        <Inline alignX="between" alignY="center">
                          <Text variant="mono" color="text.primary">
                            tx_99482 · Atelier Lyon SAS
                          </Text>
                          <Text variant="mono" color="text.primary" tabular>
                            {formatCurrency(currencyAmount(42900, 'EUR'), intlLocale)}
                          </Text>
                        </Inline>
                        <Text variant="body" color="text.secondary">
                          Embedded legacy dispute queue runs safely on warm parchment tokens.
                        </Text>
                      </Stack>
                    </Box>
                    <Button variant="primary">Review Classic Dispute</Button>
                  </Stack>
                </Box>
              </SpinnakerThemeProvider>

              {/* Subtree 2: merchant-checkout */}
              <SpinnakerThemeProvider
                mode="subtree"
                theme="merchant-checkout"
                data-testid="theme-subtree-checkout"
              >
                <Box
                  padding="space.400"
                  backgroundColor="surface.primary"
                  keyline="accent"
                  radius="radius.md"
                >
                  <Stack gap="space.300">
                    <Inline alignX="between" alignY="center">
                      <Text as="h4" variant="subheading" color="text.primary">
                        {t('tab2CheckoutSubtreeTitle')}
                      </Text>
                      <Badge status="succeeded">merchant-checkout</Badge>
                    </Inline>
                    <Text variant="caption" color="text.muted">
                      {`surface.secondary ${checkoutColors?.['surface.secondary'] ?? ''} · accent ${checkoutColors?.['accent.primary'] ?? ''}`}
                    </Text>
                    <MetricCard
                      label="Instant SEPA Checkout Authorization"
                      value={currencyAmount(184500, 'EUR')}
                      delta={basisPoints(185)}
                      locale={intlLocale}
                    />
                    <Button variant="primary">Confirm Instant Checkout</Button>
                  </Stack>
                </Box>
              </SpinnakerThemeProvider>
            </div>
          </Stack>
        </Box>
      </SpinnakerThemeProvider>

      {/* Minion Blueprint Runner */}
      <Box
        padding="space.400"
        backgroundColor="surface.primary"
        keyline="default"
        radius="radius.md"
      >
        <Stack gap="space.300">
          <Inline alignX="between" alignY="center" gap="space.200">
            <Text as="h3" variant="subheading" color="text.primary">
              {t('tab2BlueprintHeading')}
            </Text>
            <Inline gap="space.200">
              <Button
                variant="primary"
                onClick={() => {
                  setBlueprintStep(1);
                  setRunning(true);
                }}
              >
                {t('tab2RunBlueprint')}
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setRunning(false);
                  setBlueprintStep(0);
                }}
              >
                {t('tab2ResetBlueprint')}
              </Button>
            </Inline>
          </Inline>

          <div className="wb-grid-4">
            {BLUEPRINT_NODES.map((node, index) => {
              const stepNum = index + 1;
              const state =
                blueprintStep >= stepNum
                  ? blueprintStep === stepNum && running
                    ? 'active'
                    : 'done'
                  : 'pending';
              return (
                <div key={node.id} className="wb-step-node" data-state={state}>
                  <Stack gap="space.100">
                    <Badge
                      status={
                        state === 'done' ? 'succeeded' : state === 'active' ? 'disputed' : 'neutral'
                      }
                    >
                      {state.toUpperCase()}
                    </Badge>
                    <Text variant="caption" color="text.primary">
                      {node.title}
                    </Text>
                    <Text variant="caption" color="text.muted">
                      {node.detail}
                    </Text>
                  </Stack>
                </div>
              );
            })}
          </div>

          <div className="wb-grid-2">
            <Stack gap="space.150">
              <Text variant="caption" color="text.danger">
                {t('tab2BeforeLabel')}
              </Text>
              <pre className="wb-code-block">
                <code>{LEGACY_BOOTSTRAP_SNIPPET}</code>
              </pre>
            </Stack>

            <Stack gap="space.150">
              <Inline alignX="between" alignY="center">
                <Text variant="caption" color="text.success">
                  {t('tab2AfterLabel')}
                </Text>
                <Badge status={migrationComplete ? 'succeeded' : 'neutral'}>
                  {migrationComplete ? 'Migrated & Verified' : 'Awaiting Run'}
                </Badge>
              </Inline>
              <pre className="wb-code-block">
                <code>{MIGRATED_SPINNAKER_SNIPPET}</code>
              </pre>
              {migrationComplete ? (
                <SpinnakerThemeProvider mode="subtree" theme="classic-compat">
                  <Box
                    padding="space.300"
                    backgroundColor="surface.primary"
                    keyline="accent"
                    radius="radius.md"
                  >
                    <Stack gap="space.200">
                      <Inline alignX="between" alignY="center">
                        <Badge status="disputed">Dispute Open</Badge>
                        <Text variant="mono" color="text.primary" tabular>
                          {formatCurrency(currencyAmount(42900, 'EUR'), intlLocale)}
                        </Text>
                      </Inline>
                      <Text variant="body" color="text.secondary">
                        Cardholder claims unrecognized 3DS2 charge on tx_99482.
                      </Text>
                    </Stack>
                  </Box>
                </SpinnakerThemeProvider>
              ) : null}
            </Stack>
          </div>
        </Stack>
      </Box>
    </Stack>
  );
}
