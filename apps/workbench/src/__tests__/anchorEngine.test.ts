import { describe, expect, it } from 'vitest';
import {
  captureCommentSignals,
  type PinnedComment,
  type RenderedAnchorTarget,
  resolveCommentAgainstTargets,
} from '../engine/anchorEngine.js';

const BASE_TARGETS: RenderedAnchorTarget[] = [
  {
    semanticLabel: 'card:net-volume',
    stableId: 'metric-net-vol-q4',
    textEvidence: '€142,850.00',
    domPath: 'main/section[1]/div[2]',
    listKey: null,
  },
  {
    semanticLabel: 'card:disputed-exposure',
    stableId: 'metric-disputed-q4',
    textEvidence: '€429.00',
    domPath: 'main/section[1]/div[3]',
    listKey: null,
  },
];

function makeComment(target: RenderedAnchorTarget): PinnedComment {
  return {
    id: 'cmt_1',
    body: 'Verify Q4 rounding',
    createdAtIso: '2026-12-02T12:00:00Z',
    capturedSignals: captureCommentSignals(
      target,
      { drawerOpen: false, activeTab: 'comment-anchoring' },
      BASE_TARGETS,
    ),
    status: 'Attached',
    resolutionReason: 'Initial pin',
    matchedSignals: ['semanticLabel', 'stableId', 'textEvidence', 'domPath'],
  };
}

describe('Harbor multi-signal comment anchoring engine', () => {
  it('re-attaches comment as Attached when DOM layout grid is reordered', () => {
    const netVol = BASE_TARGETS[0];
    expect(netVol).toBeDefined();
    if (!netVol) return;

    const pinned = makeComment(netVol);
    const reordered: RenderedAnchorTarget[] = [
      { ...netVol, domPath: 'main/section[2]/div[1]' },
      ...(BASE_TARGETS[1] ? [BASE_TARGETS[1]] : []),
    ];

    const resolved = resolveCommentAgainstTargets(pinned, reordered);
    expect(resolved.status).toBe('Attached');
    expect(resolved.matchedSignals).toContain('semanticLabel');
    expect(resolved.matchedSignals).toContain('stableId');
  });

  it('flags comment as Needs Review when stableId matches but textEvidence mutated', () => {
    const netVol = BASE_TARGETS[0];
    if (!netVol) return;

    const pinned = makeComment(netVol);
    const mutated: RenderedAnchorTarget[] = [{ ...netVol, textEvidence: '€149,120.50' }];

    const resolved = resolveCommentAgainstTargets(pinned, mutated);
    expect(resolved.status).toBe('Needs Review');
    expect(resolved.resolutionReason).toContain('€149,120.50');
  });

  it('flags comment as Orphaned when all 7 anchor signals disappear', () => {
    const disputed = BASE_TARGETS[1];
    if (!disputed) return;

    const pinned = makeComment(disputed);
    const removed: RenderedAnchorTarget[] = BASE_TARGETS[0] ? [BASE_TARGETS[0]] : [];

    const resolved = resolveCommentAgainstTargets(pinned, removed);
    expect(resolved.status).toBe('Orphaned');
    expect(resolved.matchedSignals).toHaveLength(0);
  });
});
