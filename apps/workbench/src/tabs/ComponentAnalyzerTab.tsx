import { verifyUiSnippet } from '@spinnaker/eslint-plugin/browser';
import { Badge, Box, Button, Inline, Stack, Text } from '@spinnaker/ui';
import { useMemo, useState } from 'react';
import {
  ANALYZER_SAMPLES,
  type AnalyzerSample,
  DEFAULT_ANALYZER_SAMPLE,
} from '../data/sampleComponents.js';
import { useI18n } from '../i18n/I18nContext.js';
import { computeLineDiff, hasDiffChanges, summarizeDiff } from '../utils/lineDiff.js';

export function ComponentAnalyzerTab() {
  const { t } = useI18n();
  const [selectedSampleId, setSelectedSampleId] = useState<AnalyzerSample['id']>(
    DEFAULT_ANALYZER_SAMPLE.id,
  );
  const [sourceCode, setSourceCode] = useState<string>(DEFAULT_ANALYZER_SAMPLE.code);
  const [analyzedCode, setAnalyzedCode] = useState<string>(DEFAULT_ANALYZER_SAMPLE.code);
  const [result, setResult] = useState(() =>
    verifyUiSnippet(DEFAULT_ANALYZER_SAMPLE.code, {
      filePath: DEFAULT_ANALYZER_SAMPLE.filePath,
    }),
  );
  const [statusMessage, setStatusMessage] = useState<string>('');

  const activeSample =
    ANALYZER_SAMPLES.find((sample) => sample.id === selectedSampleId) ?? DEFAULT_ANALYZER_SAMPLE;
  const activeFilePath = activeSample.filePath;
  const isEmptySource = sourceCode.trim().length === 0;
  const isStale = !isEmptySource && sourceCode !== analyzedCode;

  const diffLines = useMemo(
    () => computeLineDiff(analyzedCode, result.safeAutofixedCode),
    [analyzedCode, result.safeAutofixedCode],
  );
  const diffHasChanges = hasDiffChanges(diffLines);
  const diffSummary = useMemo(() => summarizeDiff(diffLines), [diffLines]);
  const canApplySafeFixes = !isEmptySource && !isStale && result.safeAutofixedCode !== analyzedCode;

  const handleSelectSample = (sample: AnalyzerSample) => {
    const nextResult = verifyUiSnippet(sample.code, { filePath: sample.filePath });
    setSelectedSampleId(sample.id);
    setSourceCode(sample.code);
    setAnalyzedCode(sample.code);
    setResult(nextResult);
    setStatusMessage(
      t('analyzerStatusAnalyzed', {
        filePath: sample.filePath,
        total: nextResult.diagnostics.length,
        safe: nextResult.safeFixCount,
        review: nextResult.reviewRequiredCount,
      }),
    );
  };

  const handleRunAnalysis = () => {
    if (isEmptySource) return;
    const nextResult = verifyUiSnippet(sourceCode, { filePath: activeFilePath });
    setAnalyzedCode(sourceCode);
    setResult(nextResult);
    setStatusMessage(
      t('analyzerStatusAnalyzed', {
        filePath: activeFilePath,
        total: nextResult.diagnostics.length,
        safe: nextResult.safeFixCount,
        review: nextResult.reviewRequiredCount,
      }),
    );
  };

  const handleApplySafeFixes = () => {
    if (!canApplySafeFixes) return;
    const nextCode = result.safeAutofixedCode;
    const nextResult = verifyUiSnippet(nextCode, { filePath: activeFilePath });
    setSourceCode(nextCode);
    setAnalyzedCode(nextCode);
    setResult(nextResult);
    setStatusMessage(
      t('analyzerStatusSafeApplied', {
        filePath: activeFilePath,
        remaining: nextResult.diagnostics.length,
      }),
    );
  };

  const handleReset = () => {
    const nextResult = verifyUiSnippet(activeSample.code, { filePath: activeSample.filePath });
    setSourceCode(activeSample.code);
    setAnalyzedCode(activeSample.code);
    setResult(nextResult);
    setStatusMessage(t('analyzerStatusReset', { filePath: activeSample.filePath }));
  };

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
            <Stack gap="space.100">
              <Text as="h2" variant="heading" color="text.primary">
                {t('analyzerHeading')}
              </Text>
              <Text variant="body" color="text.secondary">
                {t('analyzerSummary')}
              </Text>
            </Stack>
            <Inline gap="space.150">
              {isEmptySource ? (
                <Badge status="neutral">{t('analyzerEmptyBadge')}</Badge>
              ) : (
                <>
                  <Badge status={result.passed ? 'succeeded' : 'flagged'}>
                    {result.passed
                      ? t('analyzerPassedBadge')
                      : t('analyzerDiagnosticsCountBadge', { count: result.diagnostics.length })}
                  </Badge>
                  <Badge status="succeeded">
                    {t('analyzerSafeCountBadge', { count: result.safeFixCount })}
                  </Badge>
                  <Badge status={result.reviewRequiredCount > 0 ? 'disputed' : 'neutral'}>
                    {t('analyzerReviewCountBadge', { count: result.reviewRequiredCount })}
                  </Badge>
                  <Badge status="neutral">{`${result.durationMs}ms`}</Badge>
                </>
              )}
            </Inline>
          </Inline>

          <Stack gap="space.150">
            <fieldset className="wb-analyzer-sample-grid">
              <legend className="wb-sr-only">{t('analyzerSamplesGroupLabel')}</legend>
              {ANALYZER_SAMPLES.map((sample) => {
                const selected = sample.id === selectedSampleId;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    className="wb-sample-btn"
                    aria-pressed={selected}
                    onClick={() => handleSelectSample(sample)}
                  >
                    <span className="wb-sample-title">{t(sample.labelKey)}</span>
                    <span className="wb-sample-file">{sample.filePath}</span>
                  </button>
                );
              })}
            </fieldset>
            <Text variant="caption" color="text.muted">
              {t(activeSample.descriptionKey)}
            </Text>
          </Stack>
        </Stack>
      </Box>

      <Box
        padding="space.400"
        backgroundColor="surface.primary"
        keyline="accent"
        radius="radius.md"
      >
        <div className="wb-grid-2">
          <Stack gap="space.200">
            <Inline alignX="between" alignY="center" gap="space.150">
              <Text
                as="label"
                htmlFor="component-analyzer-input"
                variant="subheading"
                color="text.primary"
              >
                {t('analyzerSourceLabel', { filePath: activeFilePath })}
              </Text>
              {isStale ? <Badge status="disputed">{t('analyzerStaleBadge')}</Badge> : null}
            </Inline>
            <textarea
              id="component-analyzer-input"
              className="wb-textarea wb-analyzer-textarea"
              spellCheck={false}
              value={sourceCode}
              onChange={(event) => setSourceCode(event.target.value)}
            />
            <Inline gap="space.200">
              <Button variant="primary" disabled={isEmptySource} onClick={handleRunAnalysis}>
                {t('analyzerRunAction')}
              </Button>
              <Button
                variant="secondary"
                disabled={!canApplySafeFixes}
                onClick={handleApplySafeFixes}
              >
                {t('analyzerApplySafeAction')}
              </Button>
              <Button variant="secondary" onClick={handleReset}>
                {t('analyzerResetAction')}
              </Button>
            </Inline>
            <output aria-live="polite" className="wb-copy-status">
              {statusMessage}
            </output>
          </Stack>

          <Stack gap="space.200">
            <Text as="h3" variant="subheading" color="text.primary">
              {t('analyzerDiagnosticsHeading', {
                count: isEmptySource ? 0 : result.diagnostics.length,
              })}
            </Text>
            {isEmptySource ? (
              <Box padding="space.300" backgroundColor="surface.secondary" radius="radius.md">
                <Text variant="body" color="text.primary">
                  {t('analyzerEmptyPrompt')}
                </Text>
              </Box>
            ) : result.diagnostics.length > 0 ? (
              <Stack gap="space.150">
                {result.diagnostics.map((diag) => {
                  const isSyntax = diag.ruleId === 'spinnaker/syntax-error';
                  const isSafe = diag.fixable && diag.fixSafety === 'safe';
                  const safetyStatus = isSyntax ? 'flagged' : isSafe ? 'succeeded' : 'disputed';
                  const safetyLabel = isSyntax
                    ? t('analyzerSafetySyntax')
                    : isSafe
                      ? t('analyzerSafetySafe')
                      : t('analyzerSafetyReview');

                  return (
                    <Box
                      key={diag.id}
                      padding="space.200"
                      backgroundColor={
                        isSyntax
                          ? 'surface.dangerSubtle'
                          : isSafe
                            ? 'surface.successSubtle'
                            : 'surface.warningSubtle'
                      }
                      radius="radius.sm"
                    >
                      <Stack gap="space.100">
                        <Inline alignX="between" alignY="center" gap="space.150">
                          <Text variant="mono" color="text.primary">
                            {`${diag.ruleId} · ${diag.filePath}:${diag.line}:${diag.column}`}
                          </Text>
                          <Badge status={safetyStatus}>{safetyLabel}</Badge>
                        </Inline>
                        <Text variant="caption" color="text.primary">
                          {diag.message}
                        </Text>
                        <Text variant="caption" color="text.secondary">
                          {t('analyzerSuggestionPrefix', { suggestion: diag.suggestion })}
                        </Text>
                      </Stack>
                    </Box>
                  );
                })}
              </Stack>
            ) : (
              <Box padding="space.300" backgroundColor="surface.successSubtle" radius="radius.md">
                <Text variant="body" color="text.success">
                  {t('analyzerDiagnosticsEmpty')}
                </Text>
              </Box>
            )}
          </Stack>
        </div>
      </Box>

      <Box
        padding="space.400"
        backgroundColor="surface.primary"
        keyline="default"
        radius="radius.md"
      >
        <Stack gap="space.200">
          <Inline alignX="between" alignY="center" gap="space.200">
            <Text as="h3" variant="subheading" color="text.primary">
              {t('analyzerDiffHeading')}
            </Text>
            {!isEmptySource && diffHasChanges ? (
              <Badge status="succeeded">
                {t('analyzerDiffSummary', {
                  added: diffSummary.added,
                  removed: diffSummary.removed,
                })}
              </Badge>
            ) : null}
          </Inline>

          {isEmptySource ? (
            <Box padding="space.300" backgroundColor="surface.secondary" radius="radius.md">
              <Text variant="body" color="text.primary">
                {t('analyzerEmptyPrompt')}
              </Text>
            </Box>
          ) : diffHasChanges ? (
            <section
              className="wb-diff-viewer"
              aria-label={t('analyzerDiffRegionLabel')}
              // biome-ignore lint/a11y/noNoninteractiveTabindex: Required for WCAG scrollable-region-focusable on horizontal diff overflow
              tabIndex={0}
            >
              {diffLines.map((line, index) => {
                const lineClass =
                  line.type === 'added'
                    ? 'wb-diff-line wb-diff-line-added'
                    : line.type === 'removed'
                      ? 'wb-diff-line wb-diff-line-removed'
                      : 'wb-diff-line wb-diff-line-unchanged';
                const marker = line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' ';
                return (
                  <div
                    key={`${line.type}-${line.lineNumberBefore ?? 'x'}-${line.lineNumberAfter ?? 'y'}-${index}`}
                    className={lineClass}
                  >
                    <span className="wb-diff-gutter">
                      {line.lineNumberBefore !== null ? String(line.lineNumberBefore) : ''}
                    </span>
                    <span className="wb-diff-gutter">
                      {line.lineNumberAfter !== null ? String(line.lineNumberAfter) : ''}
                    </span>
                    <span className="wb-diff-gutter">{marker}</span>
                    <span className="wb-diff-code">{line.text}</span>
                  </div>
                );
              })}
            </section>
          ) : (
            <Box
              padding="space.300"
              backgroundColor={result.passed ? 'surface.successSubtle' : 'surface.secondary'}
              radius="radius.md"
            >
              <Text variant="body" color={result.passed ? 'text.success' : 'text.primary'}>
                {result.passed
                  ? t('analyzerDiffNoSafeChangesClean')
                  : t('analyzerDiffNoSafeChangesReview')}
              </Text>
            </Box>
          )}
        </Stack>
      </Box>
    </Stack>
  );
}
