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
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Q4_KPI_SPARKLINE } from '../data/fintechData.js';
import { useI18n } from '../i18n/I18nContext.js';
import { analyzeComputedColorDuplicates } from '../utils/colorGrouping.js';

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
  readonly attempt: number;
}

export function ColorExplorerTab() {
  const { t, intlLocale } = useI18n();
  const [selectedTheme, setSelectedTheme] = useState<SpinnakerThemeName>(
    SPINNAKER_THEMES[0] ?? 'modern-ledger',
  );
  const [selectedToken, setSelectedToken] = useState<SemanticColorToken | null>(null);
  const [computedState, setComputedState] = useState<ComputedColorState | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<CopyFeedbackState | null>(null);
  const scopeRef = useRef<HTMLElement | null>(null);
  const pendingFocusTokenRef = useRef<SemanticColorToken | null>(null);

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

  useIsomorphicLayoutEffect(() => {
    if (selectedToken !== null) {
      pendingFocusTokenRef.current = null;
      return;
    }
    const tokenToFocus = pendingFocusTokenRef.current;
    if (!tokenToFocus) return;
    pendingFocusTokenRef.current = null;
    const target = scopeRef.current?.querySelector<HTMLButtonElement>(
      `[data-testid="token-row-${tokenToFocus}"] button[aria-pressed]`,
    );
    if (target?.isConnected) {
      target.focus();
    }
  }, [selectedToken]);

  const handleClearSelection = () => {
    if (!selectedToken) return;
    pendingFocusTokenRef.current = selectedToken;
    setSelectedToken(null);
  };

  const handleCopy = async (cssVar: string) => {
    try {
      if (
        typeof navigator === 'undefined' ||
        typeof navigator.clipboard?.writeText !== 'function'
      ) {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(cssVar);
      setCopyFeedback((prev) => ({
        status: 'success',
        cssVar,
        attempt: prev && prev.status === 'success' && prev.cssVar === cssVar ? prev.attempt + 1 : 1,
      }));
    } catch {
      setCopyFeedback((prev) => ({
        status: 'error',
        cssVar,
        attempt: prev && prev.status === 'error' && prev.cssVar === cssVar ? prev.attempt + 1 : 1,
      }));
    }
  };

  const hasMeasuredCurrentTheme = computedState?.theme === selectedTheme;
  const activeComputed = hasMeasuredCurrentTheme ? computedState.values : undefined;
  const analysis = useMemo(
    () => analyzeComputedColorDuplicates(COLOR_TOKEN_ENTRIES, activeComputed),
    [activeComputed],
  );
  const selectedRelation = selectedToken ? analysis.byToken[selectedToken] : undefined;

  return (
    <Stack gap="space.400">
      <div>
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
              {t('colorExplorerSummary', { count: COLOR_TOKEN_ENTRIES.length })}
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

        <output
          aria-live="polite"
          className="wb-copy-status"
          data-testid="color-explorer-copy-status"
        >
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
                  ? copyFeedback.attempt > 1
                    ? t('colorExplorerCopySuccessRepeated', {
                        cssVar: copyFeedback.cssVar,
                        count: copyFeedback.attempt,
                      })
                    : t('colorExplorerCopySuccess', { cssVar: copyFeedback.cssVar })
                  : copyFeedback.attempt > 1
                    ? t('colorExplorerCopyFailureRepeated', {
                        cssVar: copyFeedback.cssVar,
                        count: copyFeedback.attempt,
                      })
                    : t('colorExplorerCopyFailure', { cssVar: copyFeedback.cssVar })}
              </Text>
            </Box>
          ) : null}
        </output>
      </div>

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

              <Box
                as="section"
                aria-label={t('colorExplorerSharedHeading', {
                  count: analysis.duplicateGroups.length,
                })}
                padding="space.300"
                backgroundColor="surface.primary"
                keyline="default"
                radius="radius.md"
                data-testid="color-explorer-shared-values"
              >
                <Stack gap="space.200">
                  <Text as="h3" variant="subheading" color="text.primary">
                    {t('colorExplorerSharedHeading', {
                      count: analysis.duplicateGroups.length,
                    })}
                  </Text>
                  <Text variant="caption" color="text.secondary">
                    {t('colorExplorerSharedSummary', { theme: selectedTheme })}
                  </Text>
                  {!hasMeasuredCurrentTheme ? null : analysis.computedCount === 0 ? (
                    <Inline gap="space.150" alignY="center">
                      <Badge status="flagged">{t('colorExplorerValueUnavailable')}</Badge>
                      <Text variant="caption" color="text.muted">
                        {t('colorExplorerSharedUnavailable')}
                      </Text>
                    </Inline>
                  ) : analysis.duplicateGroups.length === 0 ? (
                    <Text variant="caption" color="text.muted">
                      {t('colorExplorerSharedNone', { theme: selectedTheme })}
                    </Text>
                  ) : (
                    <Stack gap="space.150">
                      {analysis.duplicateGroups.map((group) => {
                        const firstToken = group.tokens[0];
                        return (
                          <Box
                            key={group.normalizedColor}
                            padding="space.200"
                            backgroundColor="surface.secondary"
                            keyline="default"
                            radius="radius.sm"
                            data-testid={`shared-group-${group.normalizedColor}`}
                          >
                            <Inline alignX="between" alignY="center" gap="space.200">
                              <Inline alignY="center" gap="space.200">
                                {firstToken ? (
                                  <span
                                    className="wb-color-swatch"
                                    data-css-var={COLOR_CSS_VAR_MAP[firstToken]}
                                    aria-hidden="true"
                                  />
                                ) : null}
                                <Text as="span" variant="mono" color="text.primary" tabular>
                                  {group.displayValue}
                                </Text>
                                <Badge status="neutral">
                                  {t('colorExplorerGroupTokenCount', {
                                    count: group.tokens.length,
                                  })}
                                </Badge>
                              </Inline>
                              <Inline gap="space.100">
                                {group.tokens.map((tok) => (
                                  <Badge
                                    key={tok}
                                    status={selectedToken === tok ? 'refunded' : 'neutral'}
                                  >
                                    {tok}
                                  </Badge>
                                ))}
                              </Inline>
                            </Inline>
                          </Box>
                        );
                      })}
                    </Stack>
                  )}
                </Stack>
              </Box>

              {selectedToken ? (
                <Box
                  as="section"
                  aria-label={t('colorExplorerRelationRegionLabel')}
                  padding="space.300"
                  backgroundColor="surface.secondary"
                  keyline="accent"
                  radius="radius.md"
                  data-testid="color-explorer-relationship"
                >
                  <Stack gap="space.200">
                    <Inline alignX="between" alignY="center" gap="space.200">
                      <Inline alignY="center" gap="space.200">
                        <span
                          className="wb-color-swatch"
                          data-css-var={COLOR_CSS_VAR_MAP[selectedToken]}
                          aria-hidden="true"
                        />
                        <Text as="h3" variant="subheading" color="text.primary">
                          {t('colorExplorerRelationHeading', { token: selectedToken })}
                        </Text>
                      </Inline>
                      <Button variant="secondary" onClick={handleClearSelection}>
                        {t('colorExplorerClearSelection')}
                      </Button>
                    </Inline>

                    {!selectedRelation ? (
                      <Inline alignY="center" gap="space.150">
                        <Badge status="flagged">{t('colorExplorerValueUnavailable')}</Badge>
                        <Text variant="caption" color="text.danger">
                          {t('colorExplorerRelationUnavailable', {
                            token: selectedToken,
                            theme: selectedTheme,
                          })}
                        </Text>
                      </Inline>
                    ) : selectedRelation.sharedWith.length > 0 ? (
                      <Stack gap="space.150">
                        <Text variant="body" color="text.secondary">
                          {t('colorExplorerRelationMatches', {
                            value: selectedRelation.displayValue,
                            count: selectedRelation.sharedWith.length,
                            theme: selectedTheme,
                          })}
                        </Text>
                        <Inline gap="space.100">
                          {selectedRelation.sharedWith.map((peer) => (
                            <Badge key={peer} status="neutral" data-testid="relationship-peer">
                              {peer}
                            </Badge>
                          ))}
                        </Inline>
                      </Stack>
                    ) : (
                      <Text variant="body" color="text.secondary">
                        {t('colorExplorerRelationUnique', {
                          value: selectedRelation.displayValue,
                          theme: selectedTheme,
                        })}
                      </Text>
                    )}
                  </Stack>
                </Box>
              ) : null}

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
                        const relationship = analysis.byToken[token];
                        const isSelected = selectedToken === token;
                        const isMatchingPeer = Boolean(
                          selectedToken &&
                            selectedRelation &&
                            selectedRelation.sharedWith.includes(token),
                        );

                        return (
                          <tr
                            key={token}
                            data-testid={`token-row-${token}`}
                            data-active={isSelected || isMatchingPeer ? 'true' : undefined}
                          >
                            <td>
                              <span
                                className="wb-color-swatch"
                                data-css-var={cssVar}
                                aria-hidden="true"
                              />
                            </td>
                            <td>
                              <Button
                                variant={isSelected ? 'primary' : 'secondary'}
                                aria-pressed={isSelected}
                                onClick={() =>
                                  setSelectedToken((prev) => (prev === token ? null : token))
                                }
                              >
                                <Text
                                  as="span"
                                  variant="mono"
                                  color={isSelected ? 'text.inverse' : 'text.primary'}
                                >
                                  {token}
                                </Text>
                              </Button>
                            </td>
                            <td>
                              <Text as="span" variant="mono" color="text.secondary">
                                {cssVar}
                              </Text>
                            </td>
                            <td data-value-source={valueSource}>
                              {valueSource === 'computed' ? (
                                <Inline alignY="center" gap="space.150">
                                  <Text
                                    as="span"
                                    variant="mono"
                                    color="text.primary"
                                    tabular
                                    data-testid={`token-value-${token}`}
                                  >
                                    {computedValue}
                                  </Text>
                                  {relationship && relationship.groupSize > 1 ? (
                                    <Badge status="neutral">
                                      {t('colorExplorerSharedCountBadge', {
                                        count: relationship.groupSize,
                                      })}
                                    </Badge>
                                  ) : null}
                                </Inline>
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
