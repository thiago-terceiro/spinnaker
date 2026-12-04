export type AnchorResolutionStatus = 'Attached' | 'Needs Review' | 'Orphaned';

export interface AnchorSignals {
  readonly semanticLabel: string;
  readonly stableId: string;
  readonly textEvidence: string;
  readonly domPath: string;
  readonly listKey: string | null;
  readonly surroundingState: Readonly<Record<string, string | boolean | number>>;
  readonly isUniqueAtCreation: boolean;
}

export interface RenderedAnchorTarget {
  readonly semanticLabel: string;
  readonly stableId: string;
  readonly textEvidence: string;
  readonly domPath: string;
  readonly listKey: string | null;
}

export interface PinnedComment {
  readonly id: string;
  readonly body: string;
  readonly createdAtIso: string;
  readonly capturedSignals: AnchorSignals;
  readonly status: AnchorResolutionStatus;
  readonly resolutionReason: string;
  readonly matchedSignals: readonly string[];
}

export function captureCommentSignals(
  target: RenderedAnchorTarget,
  surroundingState: Record<string, string | boolean | number>,
  existingTargets: readonly RenderedAnchorTarget[],
): AnchorSignals {
  const sameIdCount = existingTargets.filter((t) => t.stableId === target.stableId).length;
  return {
    semanticLabel: target.semanticLabel,
    stableId: target.stableId,
    textEvidence: target.textEvidence,
    domPath: target.domPath,
    listKey: target.listKey,
    surroundingState,
    isUniqueAtCreation: sameIdCount <= 1,
  };
}

/**
 * Harbor Pattern multi-signal comment resolver.
 * 1. Matches by stableId + semanticLabel + listKey even if domPath moved -> Attached (or Needs Review if textEvidence mutated).
 * 2. Falls back to textEvidence + semanticLabel if stableId shifted.
 * 3. Returns Orphaned when all identifying signals are absent from the rewritten AST/DOM.
 */
export function resolveCommentAgainstTargets(
  comment: PinnedComment,
  currentTargets: readonly RenderedAnchorTarget[],
): PinnedComment {
  const sig = comment.capturedSignals;

  const exactMatch = currentTargets.find(
    (t) =>
      t.stableId === sig.stableId &&
      t.semanticLabel === sig.semanticLabel &&
      t.listKey === sig.listKey,
  );

  if (exactMatch) {
    const matchedSignals: string[] = ['semanticLabel', 'stableId'];
    if (sig.listKey !== null) matchedSignals.push('listKey');
    if (exactMatch.domPath === sig.domPath) matchedSignals.push('domPath');

    if (exactMatch.textEvidence !== sig.textEvidence) {
      return {
        ...comment,
        status: 'Needs Review',
        matchedSignals,
        resolutionReason: `Matched stableId (${sig.stableId}) and semanticLabel (${sig.semanticLabel}), but textEvidence mutated from "${sig.textEvidence}" to "${exactMatch.textEvidence}".`,
      };
    }

    matchedSignals.push('textEvidence');
    const pathMoved = exactMatch.domPath !== sig.domPath;
    return {
      ...comment,
      status: 'Attached',
      matchedSignals,
      resolutionReason: pathMoved
        ? `Re-attached after DOM path moved (${sig.domPath} -> ${exactMatch.domPath}) via semanticLabel + stableId.`
        : 'All primary structural and text signals intact.',
    };
  }

  const fallbackMatch = currentTargets.find(
    (t) => t.semanticLabel === sig.semanticLabel && t.textEvidence === sig.textEvidence,
  );
  if (fallbackMatch) {
    return {
      ...comment,
      status: 'Needs Review',
      matchedSignals: ['semanticLabel', 'textEvidence'],
      resolutionReason: `Recovered via semanticLabel + textEvidence after stableId changed (${sig.stableId} -> ${fallbackMatch.stableId}).`,
    };
  }

  return {
    ...comment,
    status: 'Orphaned',
    matchedSignals: [],
    resolutionReason: `All 7 anchor signals absent (${sig.semanticLabel} / ${sig.stableId} removed in rewrite). Preserved in Orphaned Triage Drawer.`,
  };
}
