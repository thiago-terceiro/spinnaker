import type { SemanticColorToken } from '@spinnaker/tokens';

export interface DuplicateColorGroup {
  readonly normalizedColor: string;
  readonly displayValue: string;
  readonly tokens: readonly SemanticColorToken[];
}

export interface TokenColorRelationship {
  readonly normalizedColor: string;
  readonly displayValue: string;
  readonly sharedWith: readonly SemanticColorToken[];
  readonly groupSize: number;
}

export interface ComputedColorAnalysis {
  readonly computedCount: number;
  readonly duplicateGroups: readonly DuplicateColorGroup[];
  readonly byToken: Partial<Record<SemanticColorToken, TokenColorRelationship>>;
}

function toHexByte(channel: number): string {
  return channel.toString(16).padStart(2, '0');
}

/**
 * Normalizes a resolved CSS color string for exact-equality grouping without fuzzy rounding.
 * Equivalent representations of the same color (e.g. `#fff`, `#FFFFFF`, `rgb(255, 255, 255)`)
 * produce the same canonical hex key, while distinct colors remain strictly separate.
 */
export function normalizeResolvedColor(raw: string): string {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return '';

  const shortHex = /^#([0-9a-f]{3})$/.exec(trimmed);
  if (shortHex?.[1]) {
    const [r, g, b] = shortHex[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`;
  }

  const shortHexAlpha = /^#([0-9a-f]{4})$/.exec(trimmed);
  if (shortHexAlpha?.[1]) {
    const [r, g, b, a] = shortHexAlpha[1].split('');
    return `#${r}${r}${g}${g}${b}${b}${a}${a}`;
  }

  if (/^#(?:[0-9a-f]{6}|[0-9a-f]{8})$/.test(trimmed)) {
    return trimmed;
  }

  const rgbMatch =
    /^rgba?\(\s*(\d{1,3})\s*(?:,|\s)\s*(\d{1,3})\s*(?:,|\s)\s*(\d{1,3})(?:\s*(?:,|\/)\s*([0-9.]+%?))?\s*\)$/.exec(
      trimmed,
    );
  if (rgbMatch?.[1] && rgbMatch[2] && rgbMatch[3]) {
    const r = Number.parseInt(rgbMatch[1], 10);
    const g = Number.parseInt(rgbMatch[2], 10);
    const b = Number.parseInt(rgbMatch[3], 10);
    const alphaRaw = rgbMatch[4];
    const alphaIsOpaque =
      alphaRaw === undefined || alphaRaw === '1' || alphaRaw === '1.0' || alphaRaw === '100%';

    if (r <= 255 && g <= 255 && b <= 255 && alphaIsOpaque) {
      return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
    }
  }

  return trimmed.replace(/\s+/g, ' ');
}

export function analyzeComputedColorDuplicates(
  entries: ReadonlyArray<readonly [SemanticColorToken, string]>,
  computedValues: Partial<Record<SemanticColorToken, string>> | undefined,
): ComputedColorAnalysis {
  if (!computedValues) {
    return { computedCount: 0, duplicateGroups: [], byToken: {} };
  }

  const groupsByColor = new Map<string, { displayValue: string; tokens: SemanticColorToken[] }>();
  let computedCount = 0;

  for (const [token] of entries) {
    const rawValue = computedValues[token]?.trim();
    if (!rawValue) continue;
    computedCount += 1;

    const normalized = normalizeResolvedColor(rawValue);
    const existing = groupsByColor.get(normalized);
    if (existing) {
      existing.tokens.push(token);
    } else {
      groupsByColor.set(normalized, { displayValue: normalized, tokens: [token] });
    }
  }

  const duplicateGroups: DuplicateColorGroup[] = [];
  const byToken: Partial<Record<SemanticColorToken, TokenColorRelationship>> = {};

  for (const [normalizedColor, group] of groupsByColor.entries()) {
    if (group.tokens.length > 1) {
      duplicateGroups.push({
        normalizedColor,
        displayValue: group.displayValue,
        tokens: group.tokens,
      });
    }
    for (const token of group.tokens) {
      byToken[token] = {
        normalizedColor,
        displayValue: group.displayValue,
        sharedWith: group.tokens.filter((peer) => peer !== token),
        groupSize: group.tokens.length,
      };
    }
  }

  return {
    computedCount,
    duplicateGroups,
    byToken,
  };
}
