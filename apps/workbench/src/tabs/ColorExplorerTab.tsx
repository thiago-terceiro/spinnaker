import {
  COLOR_CSS_VAR_MAP,
  type SemanticColorToken,
  SPINNAKER_THEMES,
  type SpinnakerThemeName,
} from '@spinnaker/tokens';
import { SpinnakerThemeProvider } from '@spinnaker/tokens/react';
import {
  Badge,
  Box,
  Button,
  basisPoints,
  currencyAmount,
  Inline,
  MetricCard,
  Stack,
  Text,
} from '@spinnaker/ui';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Q4_KPI_SPARKLINE } from '../data/fintechData.js';
import { useI18n } from '../i18n/I18nContext.js';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const COLOR_TOKEN_ENTRIES = Object.entries(COLOR_CSS_VAR_MAP) as ReadonlyArray<
  readonly [SemanticColorToken, string]
>;

interface ComputedColorState {
  readonly theme: SpinnakerThemeName;
  readonly values: Partial<Record<SemanticColorToken, string>>;
}

interface CopyFeedbackState {
  readonly status: 'success' | 'error';
  readonly cssVar: string;
}

export function ColorExplorerTab() {
  const { t, intlLocale } = useI18n();
  const [selectedTheme, setSelectedTheme] = useState<SpinnakerThemeName>(
    SPINNAKER_THEMES[0] ?? 'modern-ledger',
  );
  const [computedState, setComputedState] = useState<ComputedColorState | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<CopyFeedbackState | null>(null);
  const scopeRef = useRef<HTMLElement | null>(null);

  useIsomorphicLayoutEffect(() => {
    const node = scopeRef.current;
    if (!node || typeof window === 'undefined') return;
    const scopeElement = node.closest('[data-spinnaker-theme]') ?? node;
    const computed = window.getComputedStyle(scopeElement);
    const values: Partial<Record<SemanticColorToken, string>> = {};
    for (const [token, cssVar] of COLOR_TOKEN_ENTRIES) {
      const value = computed.getPropertyValue(cssVar).trim();
      if (value) {
        values[token] = value;
      }
    }
    setComputedState({ theme: selectedTheme, values });
  }, [selectedTheme]);

  const handleCopy = async (cssVar: string) => {
    try {
      if (
        typeof navigator === 'undefined' ||
        typeof navigator.clipboard?.writeText !== 'function'
      ) {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(cssVar);
      setCopyFeedback({ status: 'success', cssVar });
    } catch {
      setCopyFeedback({ status: 'error', cssVar });
    }
  };

  const hasMeasuredCurrentTheme = computedState?.theme === selectedTheme;
  const activeComputed = hasMeasuredCurrentTheme ? computedState.values : undefined;

  return (
    <Stack gap="space.400">
      <Box
        padding="space.400"
        backgroundColor="surface.primary"
        keyline="default"
        radius="radius.md"
      >
        <Stack gap="space.300">
          <Inline alignX="between" alignY="center" gap="space.200">
            <Text as="h2" variant="heading" color="text.primary">
              {t('colorExplorerHeading')}
            </Text>
            <Badge status="refunded" data-testid="color-explorer-active-theme">
              {t('colorExplorerActiveThemeLabel', { theme: selectedTheme })}
            </Badge>
          </Inline>

          <Text variant="body" color="text.secondary">
            {t('colorExplorerSummary')}
          </Text>

          <Stack gap="space.150">
            <Text as="span" variant="caption" color="text.muted">
              {t('colorExplorerThemeGroupLabel')}
            </Text>
            <Inline role="group" aria-label={t('colorExplorerThemeGroupLabel')} gap="space.200">
              {SPINNAKER_THEMES.map((theme) => {
                const active = selectedTheme === theme;
                return (
                  <Button
                    key={theme}
                    variant={active ? 'primary' : 'secondary'}
                    aria-pressed={active}
                    onClick={() => setSelectedTheme(theme)}
                  >
                    {theme}
                  </Button>
                );
              })}
            </Inline>
          </Stack>
        </Stack>
      </Box>

      <output aria-live="polite" data-testid="color-explorer-copy-status">
        {copyFeedback ? (
          <Box
            padding="space.300"
            backgroundColor={
              copyFeedback.status === 'success' ? 'surface.successSubtle' : 'surface.dangerSubtle'
            }
            keyline={copyFeedback.status === 'success' ? 'default' : 'danger'}
            radius="radius.md"
          >
            <Text
              variant="caption"
              color={copyFeedback.status === 'success' ? 'text.success' : 'text.danger'}
            >
              {copyFeedback.status === 'success'
                ? t('colorExplorerCopySuccess', { cssVar: copyFeedback.cssVar })
                : t('colorExplorerCopyFailure', { cssVar: copyFeedback.cssVar })}
            </Text>
          </Box>
        ) : null}
      </output>

      <SpinnakerThemeProvider
        mode="subtree"
        theme={selectedTheme}
        data-testid="color-explorer-scope"
      >
        <section ref={scopeRef} aria-label={t('colorExplorerScopedRegionLabel')}>
          <Box
            padding="space.400"
            backgroundColor="surface.canvas"
            keyline="default"
            radius="radius.lg"
            data-testid="color-explorer-canvas"
          >
            <Stack gap="space.400">
              <Stack gap="space.200">
                <Text as="h3" variant="subheading" color="text.primary">
                  {t('colorExplorerPreviewHeading')}
                </Text>
                <Box data-testid="color-explorer-preview">
                  <MetricCard
                    label={t('colorExplorerPreviewMetricLabel')}
                    value={currencyAmount(14285000, 'EUR')}
                    delta={basisPoints(425)}
                    deltaLabel={t('colorExplorerPreviewDeltaLabel')}
                    sparkline={Q4_KPI_SPARKLINE}
                    sparklineLabel={t('colorExplorerPreviewSparklineLabel')}
                    locale={intlLocale}
                  />
                </Box>
              </Stack>

              <Stack gap="space.200">
                <Text as="h3" variant="subheading" color="text.primary">
                  {t('colorExplorerTableHeading', { count: COLOR_TOKEN_ENTRIES.length })}
                </Text>
                <section
                  className="sp-table-region"
                  aria-label={t('colorExplorerTableRegionLabel')}
                  // biome-ignore lint/a11y/noNoninteractiveTabindex: Required for WCAG scrollable-region-focusable on horizontal table overflow
                  tabIndex={0}
                >
                  <table className="sp-table">
                    <thead>
                      <tr>
                        <th scope="col">{t('colorExplorerColSwatch')}</th>
                        <th scope="col">{t('colorExplorerColToken')}</th>
                        <th scope="col">{t('colorExplorerColCssVar')}</th>
                        <th scope="col">{t('colorExplorerColValue')}</th>
                        <th scope="col">{t('colorExplorerColAction')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {COLOR_TOKEN_ENTRIES.map(([token, cssVar]) => {
                        const computedValue = activeComputed?.[token];
                        const valueSource = !hasMeasuredCurrentTheme
                          ? 'pending'
                          : computedValue
                            ? 'computed'
                            : 'unavailable';
                        return (
                          <tr key={token} data-testid={`token-row-${token}`}>
                            <td>
                              <span
                                className="wb-color-swatch"
                                data-css-var={cssVar}
                                aria-hidden="true"
                              />
                            </td>
                            <td>
                              <Text as="span" variant="mono" color="text.primary">
                                {token}
                              </Text>
                            </td>
                            <td>
                              <Text as="span" variant="mono" color="text.secondary">
                                {cssVar}
                              </Text>
                            </td>
                            <td data-value-source={valueSource}>
                              {valueSource === 'computed' ? (
                                <Text
                                  as="span"
                                  variant="mono"
                                  color="text.primary"
                                  tabular
                                  data-testid={`token-value-${token}`}
                                >
                                  {computedValue}
                                </Text>
                              ) : valueSource === 'unavailable' ? (
                                <Badge status="flagged" data-testid={`token-value-${token}`}>
                                  {t('colorExplorerValueUnavailable')}
                                </Badge>
                              ) : (
                                <Text
                                  as="span"
                                  variant="mono"
                                  color="text.muted"
                                  data-testid={`token-value-${token}`}
                                />
                              )}
                            </td>
                            <td>
                              <Button
                                variant="secondary"
                                aria-label={`${t('colorExplorerCopyAction')} ${cssVar}`}
                                onClick={() => void handleCopy(cssVar)}
                              >
                                {t('colorExplorerCopyAction')}
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </section>
              </Stack>
            </Stack>
          </Box>
        </section>
      </SpinnakerThemeProvider>
    </Stack>
  );
}
