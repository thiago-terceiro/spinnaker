export interface DiffLine {
  readonly type: 'unchanged' | 'removed' | 'added';
  readonly lineNumberBefore: number | null;
  readonly lineNumberAfter: number | null;
  readonly text: string;
}

export interface DiffSummary {
  readonly added: number;
  readonly removed: number;
}

function splitNormalizedLines(input: string): string[] {
  return input.replaceAll('\r\n', '\n').split('\n');
}

/**
 * Computes a deterministic LCS-based line diff between `before` and `after`.
 * Runs purely on source text with zero external dependencies.
 */
export function computeLineDiff(before: string, after: string): DiffLine[] {
  const beforeLines = splitNormalizedLines(before);
  const afterLines = splitNormalizedLines(after);
  const m = beforeLines.length;
  const n = afterLines.length;

  // Build DP table from the bottom up so forward reconstruction stays clean.
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array.from({ length: n + 1 }, () => 0),
  );

  for (let i = m - 1; i >= 0; i--) {
    const row = dp[i];
    const nextRow = dp[i + 1];
    if (!row || !nextRow) continue;
    for (let j = n - 1; j >= 0; j--) {
      if (beforeLines[i] === afterLines[j]) {
        row[j] = (nextRow[j + 1] ?? 0) + 1;
      } else {
        row[j] = Math.max(nextRow[j] ?? 0, row[j + 1] ?? 0);
      }
    }
  }

  const result: DiffLine[] = [];
  let i = 0;
  let j = 0;

  while (i < m && j < n) {
    if (beforeLines[i] === afterLines[j]) {
      result.push({
        type: 'unchanged',
        lineNumberBefore: i + 1,
        lineNumberAfter: j + 1,
        text: beforeLines[i] ?? '',
      });
      i++;
      j++;
    } else if ((dp[i + 1]?.[j] ?? 0) >= (dp[i]?.[j + 1] ?? 0)) {
      result.push({
        type: 'removed',
        lineNumberBefore: i + 1,
        lineNumberAfter: null,
        text: beforeLines[i] ?? '',
      });
      i++;
    } else {
      result.push({
        type: 'added',
        lineNumberBefore: null,
        lineNumberAfter: j + 1,
        text: afterLines[j] ?? '',
      });
      j++;
    }
  }

  while (i < m) {
    result.push({
      type: 'removed',
      lineNumberBefore: i + 1,
      lineNumberAfter: null,
      text: beforeLines[i] ?? '',
    });
    i++;
  }

  while (j < n) {
    result.push({
      type: 'added',
      lineNumberBefore: null,
      lineNumberAfter: j + 1,
      text: afterLines[j] ?? '',
    });
    j++;
  }

  return result;
}

export function hasDiffChanges(lines: readonly DiffLine[]): boolean {
  return lines.some((line) => line.type !== 'unchanged');
}

export function summarizeDiff(lines: readonly DiffLine[]): DiffSummary {
  let added = 0;
  let removed = 0;
  for (const line of lines) {
    if (line.type === 'added') added++;
    if (line.type === 'removed') removed++;
  }
  return { added, removed };
}
