import { verifyUiSnippet } from '@spinnaker/eslint-plugin/browser';
import { Badge, Box, Button, FilterBar, Inline, Stack, Text } from '@spinnaker/ui';
import { useMemo, useState } from 'react';
import { BENCHMARK_SUITE_SUMMARY, BENCHMARK_TASKS } from '../data/fintechData.js';
import { useI18n } from '../i18n/I18nContext.js';

const DEFAULT_SLOP_SNIPPET = `<div style={{ color: '#635bff' }}>129.99</div>`;

export function BenchmarksLinterTab() {
  const { t } = useI18n();
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [snippet, setSnippet] = useState<string>(DEFAULT_SLOP_SNIPPET);

  const verification = useMemo(() => verifyUiSnippet(snippet), [snippet]);

  const visibleTasks = BENCHMARK_TASKS.filter(
    (row) => categoryFilter === 'all' || row.category === categoryFilter,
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
            {t('tab5Heading')}
          </Text>

          <div className="wb-grid-3">
            {BENCHMARK_SUITE_SUMMARY.map((item, idx) => (
              <Box
                key={item.config}
                padding="space.400"
                backgroundColor={idx === 2 ? 'surface.accentSubtle' : 'surface.secondary'}
                keyline={idx === 2 ? 'accent' : 'default'}
                radius="radius.md"
              >
                <Stack gap="space.150">
                  <Text as="h3" variant="subheading" color="text.primary">
                    {item.config}
                  </Text>
                  <Text variant="display" color="text.primary" tabular>
                    {item.passRate}
                  </Text>
                  <Inline gap="space.150">
                    <Badge status={idx === 2 ? 'succeeded' : idx === 1 ? 'disputed' : 'flagged'}>
                      {`A11y ${item.a11yScore}`}
                    </Badge>
                    <Badge status="neutral">{`${item.avgTokens} avg tok`}</Badge>
                    <Badge status={item.rawDomLeaks === 0 ? 'succeeded' : 'flagged'}>
                      {`${item.rawDomLeaks} DOM leaks`}
                    </Badge>
                  </Inline>
                </Stack>
              </Box>
            ))}
          </div>
        </Stack>
      </Box>

      {/* 12-Task Benchmark Table */}
      <Box
        padding="space.400"
        backgroundColor="surface.primary"
        keyline="default"
        radius="radius.md"
      >
        <Stack gap="space.300">
          <Text as="h3" variant="subheading" color="text.primary">
            {t('tab5BenchmarksTitle')}
          </Text>
          <FilterBar
            groupLabel="Benchmark task category"
            options={[
              { value: 'all', label: t('tab5FilterAll') },
              { value: 'Layout', label: 'Layout' },
              { value: 'Financial', label: 'Financial' },
              { value: 'Theming', label: 'Theming' },
              { value: 'A11y', label: 'A11y' },
            ]}
            selectedValue={categoryFilter}
            onSelect={setCategoryFilter}
          />
          <section
            className="sp-table-region"
            aria-label="12-task benchmark matrix"
            // biome-ignore lint/a11y/noNoninteractiveTabindex: Required for WCAG scrollable-region-focusable on horizontal table overflow
            tabIndex={0}
          >
            <table className="sp-table">
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Category</th>
                  <th scope="col">Engineering Task</th>
                  <th scope="col">Unsteered LLM</th>
                  <th scope="col">Passive Prompt</th>
                  <th scope="col">Spinnaker Steered</th>
                  <th scope="col">Tokens (Steered)</th>
                </tr>
              </thead>
              <tbody>
                {visibleTasks.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <Text as="span" variant="mono">
                        {row.id}
                      </Text>
                    </td>
                    <td>{row.category}</td>
                    <td>{row.task}</td>
                    <td>
                      <Badge status={row.unsteeredPass ? 'succeeded' : 'flagged'}>
                        {row.unsteeredPass
                          ? `Pass (${row.unsteeredA11y})`
                          : `Fail (${row.unsteeredA11y})`}
                      </Badge>
                    </td>
                    <td>
                      <Badge status={row.passivePass ? 'succeeded' : 'disputed'}>
                        {row.passivePass ? 'Pass' : 'Fail'}
                      </Badge>
                    </td>
                    <td>
                      <Badge status="succeeded">{`Pass (${row.steeredA11y}/100)`}</Badge>
                    </td>
                    <td className="wb-tabular">{`${row.steeredTokens} tok`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </Stack>
      </Box>

      {/* Interactive AST Linter Sandbox */}
      <Box
        padding="space.400"
        backgroundColor="surface.primary"
        keyline="accent"
        radius="radius.md"
      >
        <Stack gap="space.300">
          <Inline alignX="between" alignY="center" gap="space.200">
            <Text as="h3" variant="subheading" color="text.primary">
              {t('tab5SandboxTitle')}
            </Text>
            <Inline gap="space.150">
              <Badge status={verification.passed ? 'succeeded' : 'flagged'}>
                {verification.passed
                  ? '0 Violations · Passed'
                  : `${verification.diagnostics.length} Blocking Violation(s)`}
              </Badge>
              <Badge status="neutral">{`${verification.durationMs}ms`}</Badge>
            </Inline>
          </Inline>

          <div className="wb-grid-2">
            <Stack gap="space.200">
              <Text as="label" htmlFor="ast-linter-input" variant="caption" color="text.muted">
                {t('tab5InputLabel')}
              </Text>
              <textarea
                id="ast-linter-input"
                className="wb-textarea"
                value={snippet}
                onChange={(e) => setSnippet(e.target.value)}
              />
              <Inline gap="space.200">
                <Button
                  variant="primary"
                  disabled={verification.passed}
                  onClick={() => setSnippet(verification.autofixedCode)}
                >
                  {t('tab5ApplyAutofix')}
                </Button>
                <Button variant="secondary" onClick={() => setSnippet(DEFAULT_SLOP_SNIPPET)}>
                  {t('tab5ResetSnippet')}
                </Button>
              </Inline>
            </Stack>

            <Stack gap="space.200">
              <Text variant="caption" color="text.muted">
                Deterministic Autofixed Output
              </Text>
              <pre className="wb-code-block">
                <code>{verification.autofixedCode}</code>
              </pre>

              {verification.diagnostics.length > 0 ? (
                <Stack gap="space.150">
                  {verification.diagnostics.map((diag, index) => (
                    <Box
                      key={`${diag.ruleId}-${diag.line}-${diag.column}-${index}`}
                      padding="space.200"
                      backgroundColor="surface.dangerSubtle"
                      radius="radius.sm"
                    >
                      <Stack gap="space.050">
                        <Text variant="mono" color="text.danger">
                          {`${diag.ruleId} (L${diag.line}:${diag.column})`}
                        </Text>
                        <Text variant="caption" color="text.primary">
                          {diag.message}
                        </Text>
                        <Text variant="caption" color="text.muted">
                          {diag.suggestion}
                        </Text>
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              ) : (
                <Box padding="space.300" backgroundColor="surface.successSubtle" radius="radius.md">
                  <Text variant="body" color="text.success">
                    All hard-steer AST invariants satisfied. Zero raw DOM tags, zero hardcoded
                    styles, and branded integer financial types verified.
                  </Text>
                </Box>
              )}
            </Stack>
          </div>
        </Stack>
      </Box>
    </Stack>
  );
}
