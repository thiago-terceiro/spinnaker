import {
  ActionModal,
  Badge,
  Box,
  Button,
  basisPoints,
  currencyAmount,
  Inline,
  MetricCard,
  Stack,
  Text,
  TransactionTable,
} from '@spinnaker/ui';
import { useEffect, useState } from 'react';
import { EUROPEAN_TRANSACTIONS, Q4_KPI_SPARKLINE } from '../data/fintechData.js';
import {
  captureCommentSignals,
  type PinnedComment,
  type RenderedAnchorTarget,
  resolveCommentAgainstTargets,
} from '../engine/anchorEngine.js';
import { useI18n } from '../i18n/I18nContext.js';

type CanvasRewriteMode = 'initial' | 'reordered' | 'kpi-mutated' | 'widget-removed';

const COMMENTS_STORAGE_KEY = 'spinnaker.workbench.harborComments';

function buildTargetsForMode(mode: CanvasRewriteMode): RenderedAnchorTarget[] {
  const netVolumeValue = mode === 'kpi-mutated' ? '€149,120.50' : '€142,850.00';
  const netVolumePath = mode === 'reordered' ? 'main/section[2]/div[1]' : 'main/section[1]/div[2]';
  const disputedPath = mode === 'reordered' ? 'main/section[2]/div[2]' : 'main/section[1]/div[3]';

  const targets: RenderedAnchorTarget[] = [
    {
      semanticLabel: 'card:net-volume',
      stableId: 'metric-net-vol-q4',
      textEvidence: netVolumeValue,
      domPath: netVolumePath,
      listKey: null,
    },
  ];

  if (mode !== 'widget-removed') {
    targets.push({
      semanticLabel: 'card:disputed-exposure',
      stableId: 'metric-disputed-q4',
      textEvidence: '€429.00',
      domPath: disputedPath,
      listKey: null,
    });
  }

  for (const [idx, tx] of EUROPEAN_TRANSACTIONS.slice(0, 3).entries()) {
    if (mode === 'widget-removed' && tx.id === 'tx_99482') {
      continue;
    }
    targets.push({
      semanticLabel: `row:${tx.id}`,
      stableId: `tx-row-${tx.id}`,
      textEvidence: `${tx.id} ${tx.merchant}`,
      domPath: `main/section[3]/table/tbody/tr[${idx + 1}]`,
      listKey: tx.id,
    });
  }

  targets.push({
    semanticLabel: 'button:export-sepa',
    stableId: 'btn-export-sepa',
    textEvidence: 'Export SEPA Ledger',
    domPath: 'main/section[4]/button[1]',
    listKey: null,
  });

  return targets;
}

export function CommentAnchoringTab() {
  const { t, intlLocale } = useI18n();
  const [rewriteMode, setRewriteMode] = useState<CanvasRewriteMode>('initial');
  const [noteInput, setNoteInput] = useState(
    'Verify Q4 EUR net volume rounding against SEPA ledger.',
  );
  const [comments, setComments] = useState<PinnedComment[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(COMMENTS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as PinnedComment[]) : [];
    } catch {
      return [];
    }
  });
  const [selectedCommentId, setSelectedCommentId] = useState<string | null>(null);
  const [orphanDrawerOpen, setOrphanDrawerOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(COMMENTS_STORAGE_KEY, JSON.stringify(comments));
    }
  }, [comments]);

  const currentTargets = buildTargetsForMode(rewriteMode);

  const pinTarget = (stableId: string) => {
    const target = currentTargets.find((item) => item.stableId === stableId);
    if (!target) return;

    const signals = captureCommentSignals(
      target,
      {
        drawerOpen: orphanDrawerOpen,
        activeTab: 'comment-anchoring',
        rewriteMode,
      },
      currentTargets,
    );

    const nextComment: PinnedComment = {
      id: `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      body: noteInput.trim() || `Review ${target.semanticLabel}`,
      createdAtIso: new Date().toISOString(),
      capturedSignals: signals,
      status: 'Attached',
      resolutionReason: 'Pinned at creation with full 7-signal Harbor capture.',
      matchedSignals: [
        'semanticLabel',
        'stableId',
        'textEvidence',
        'domPath',
        ...(signals.listKey ? ['listKey'] : []),
      ],
    };

    setComments((prev) => [nextComment, ...prev]);
    setSelectedCommentId(nextComment.id);
  };

  const applyRewrite = (nextMode: CanvasRewriteMode) => {
    setRewriteMode(nextMode);
    const nextTargets = buildTargetsForMode(nextMode);
    setComments((prev) => prev.map((cmt) => resolveCommentAgainstTargets(cmt, nextTargets)));
  };

  const activeComment = comments.find((c) => c.id === selectedCommentId) ?? comments[0] ?? null;

  const orphanedComments = comments.filter((c) => c.status === 'Orphaned');

  const visibleTxs = EUROPEAN_TRANSACTIONS.slice(0, 3).filter(
    (tx) => !(rewriteMode === 'widget-removed' && tx.id === 'tx_99482'),
  );

  const netVolumeAmount =
    rewriteMode === 'kpi-mutated'
      ? currencyAmount(14912050, 'EUR')
      : currencyAmount(14285000, 'EUR');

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
            {t('tab3Heading')}
          </Text>
          <Text variant="body" color="text.secondary">
            {t('tab3Summary')}
          </Text>

          <Inline alignX="between" alignY="end" gap="space.300">
            <Stack gap="space.100">
              <Text as="label" htmlFor="anchor-note-input" variant="caption" color="text.muted">
                {t('tab3PinPrompt')}
              </Text>
              <input
                id="anchor-note-input"
                type="text"
                className="sp-input"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
              />
            </Stack>

            <Inline gap="space.200">
              <Button variant="secondary" onClick={() => applyRewrite('reordered')}>
                {t('tab3Rewrite1')}
              </Button>
              <Button variant="secondary" onClick={() => applyRewrite('kpi-mutated')}>
                {t('tab3Rewrite2')}
              </Button>
              <Button variant="danger" onClick={() => applyRewrite('widget-removed')}>
                {t('tab3Rewrite3')}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setRewriteMode('initial');
                  const resetTargets = buildTargetsForMode('initial');
                  setComments((prev) =>
                    prev.map((c) => resolveCommentAgainstTargets(c, resetTargets)),
                  );
                }}
              >
                {t('tab3ResetCanvas')}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setComments([]);
                  setSelectedCommentId(null);
                }}
              >
                {t('tab3ClearComments')}
              </Button>
              <Button variant="primary" onClick={() => setOrphanDrawerOpen(true)}>
                {t('tab3OpenOrphanDrawer', { count: orphanedComments.length })}
              </Button>
            </Inline>
          </Inline>
        </Stack>
      </Box>

      <div className="wb-grid-2">
        {/* Left: Live Interactive Financial Canvas */}
        <Box
          as="section"
          aria-label="Interactive financial canvas"
          padding="space.400"
          backgroundColor="surface.primary"
          keyline="default"
          radius="radius.md"
        >
          <Stack gap="space.300">
            <Inline alignX="between" alignY="center">
              <Text as="h3" variant="subheading" color="text.primary">
                Interactive Financial Canvas
              </Text>
              <Badge status={rewriteMode === 'initial' ? 'succeeded' : 'disputed'}>
                {`DOM State: ${rewriteMode}`}
              </Badge>
            </Inline>

            <div className="wb-grid-2">
              {rewriteMode === 'reordered' ? (
                <>
                  <MetricCard
                    label="Disputed Exposure"
                    value={currencyAmount(42900, 'EUR')}
                    delta={basisPoints(-125)}
                    locale={intlLocale}
                    semanticLabel="card:disputed-exposure"
                    anchorId="metric-disputed-q4"
                    selected={activeComment?.capturedSignals.stableId === 'metric-disputed-q4'}
                    onPinSelect={() => pinTarget('metric-disputed-q4')}
                    pinActionLabel={t('tab3PinAction')}
                  />
                  <MetricCard
                    label="Net Volume (Q4)"
                    value={netVolumeAmount}
                    delta={basisPoints(425)}
                    sparkline={Q4_KPI_SPARKLINE}
                    locale={intlLocale}
                    semanticLabel="card:net-volume"
                    anchorId="metric-net-vol-q4"
                    selected={activeComment?.capturedSignals.stableId === 'metric-net-vol-q4'}
                    onPinSelect={() => pinTarget('metric-net-vol-q4')}
                    pinActionLabel={t('tab3PinAction')}
                  />
                </>
              ) : (
                <>
                  <MetricCard
                    label="Net Volume (Q4)"
                    value={netVolumeAmount}
                    delta={basisPoints(425)}
                    sparkline={Q4_KPI_SPARKLINE}
                    locale={intlLocale}
                    semanticLabel="card:net-volume"
                    anchorId="metric-net-vol-q4"
                    selected={activeComment?.capturedSignals.stableId === 'metric-net-vol-q4'}
                    onPinSelect={() => pinTarget('metric-net-vol-q4')}
                    pinActionLabel={t('tab3PinAction')}
                  />
                  {rewriteMode !== 'widget-removed' ? (
                    <MetricCard
                      label="Disputed Exposure"
                      value={currencyAmount(42900, 'EUR')}
                      delta={basisPoints(-125)}
                      locale={intlLocale}
                      semanticLabel="card:disputed-exposure"
                      anchorId="metric-disputed-q4"
                      selected={activeComment?.capturedSignals.stableId === 'metric-disputed-q4'}
                      onPinSelect={() => pinTarget('metric-disputed-q4')}
                      pinActionLabel={t('tab3PinAction')}
                    />
                  ) : null}
                </>
              )}
            </div>

            <TransactionTable
              transactions={visibleTxs}
              locale={intlLocale}
              selectedRowId={activeComment?.capturedSignals.listKey ?? null}
              onPinRow={(tx) => pinTarget(`tx-row-${tx.id}`)}
            />

            <Inline alignX="between" alignY="center">
              <Button
                variant="secondary"
                data-spinnaker-anchor="button:export-sepa"
                data-spinnaker-id="btn-export-sepa"
                onClick={() => pinTarget('btn-export-sepa')}
              >
                Export SEPA Ledger
              </Button>
              <Text variant="caption" color="text.muted">
                Click any Pin Comment button or Export SEPA Ledger to capture all 7 signals.
              </Text>
            </Inline>
          </Stack>
        </Box>

        {/* Right: 7 Captured Anchor Signals + Resolution List */}
        <Stack gap="space.300">
          <Box
            padding="space.400"
            backgroundColor="surface.primary"
            keyline="default"
            radius="radius.md"
          >
            <Stack gap="space.200">
              <Text as="h3" variant="subheading" color="text.primary">
                {t('tab3SignalsTitle')}
              </Text>
              {activeComment ? (
                <section aria-label="7 captured Harbor anchor signals">
                  <pre className="wb-code-block">
                    <code>{JSON.stringify(activeComment.capturedSignals, null, 2)}</code>
                  </pre>
                </section>
              ) : (
                <Text variant="body" color="text.muted">
                  No comment pinned yet. Click “Pin Comment” on Net Volume (Q4) or any table row.
                </Text>
              )}
            </Stack>
          </Box>

          <Box
            padding="space.400"
            backgroundColor="surface.primary"
            keyline="default"
            radius="radius.md"
          >
            <Stack gap="space.200">
              <Text as="h3" variant="subheading" color="text.primary">
                {t('tab3CommentsTitle', { count: comments.length })}
              </Text>
              {comments.map((cmt) => {
                const badgeStatus =
                  cmt.status === 'Attached'
                    ? 'succeeded'
                    : cmt.status === 'Needs Review'
                      ? 'disputed'
                      : 'flagged';
                const statusLabel =
                  cmt.status === 'Attached'
                    ? t('tab3StatusAttached')
                    : cmt.status === 'Needs Review'
                      ? t('tab3StatusNeedsReview')
                      : t('tab3StatusOrphaned');
                return (
                  <Box
                    key={cmt.id}
                    padding="space.300"
                    backgroundColor="surface.secondary"
                    keyline={cmt.id === activeComment?.id ? 'accent' : 'default'}
                    radius="radius.md"
                  >
                    <Stack gap="space.100">
                      <Inline alignX="between" alignY="center">
                        <Text variant="mono" color="text.primary">
                          {cmt.capturedSignals.semanticLabel}
                        </Text>
                        <Badge status={badgeStatus}>{statusLabel}</Badge>
                      </Inline>
                      <Text variant="body" color="text.primary">
                        {cmt.body}
                      </Text>
                      <Text variant="caption" color="text.muted">
                        {cmt.resolutionReason}
                      </Text>
                    </Stack>
                  </Box>
                );
              })}
            </Stack>
          </Box>
        </Stack>
      </div>

      <ActionModal
        open={orphanDrawerOpen}
        onClose={() => setOrphanDrawerOpen(false)}
        title={t('tab3OpenOrphanDrawer', { count: orphanedComments.length })}
        description="Comments whose 7 anchor signals disappeared during AI JSX rewrites are safely preserved here for manual triage."
        primaryAction={{
          label: 'Close Drawer',
          onClick: () => setOrphanDrawerOpen(false),
        }}
      >
        <Stack gap="space.200">
          {orphanedComments.length === 0 ? (
            <Text variant="body" color="text.muted">
              No orphaned comments. Trigger Rewrite 3 after pinning Disputed Exposure or tx_99482.
            </Text>
          ) : (
            orphanedComments.map((cmt) => (
              <Box
                key={cmt.id}
                padding="space.300"
                backgroundColor="surface.dangerSubtle"
                radius="radius.md"
              >
                <Stack gap="space.100">
                  <Text variant="mono" color="text.danger">
                    {`${cmt.capturedSignals.semanticLabel} (${cmt.capturedSignals.stableId})`}
                  </Text>
                  <Text variant="body" color="text.primary">
                    {cmt.body}
                  </Text>
                  <Text variant="caption" color="text.danger">
                    {cmt.resolutionReason}
                  </Text>
                </Stack>
              </Box>
            ))
          )}
        </Stack>
      </ActionModal>
    </Stack>
  );
}
