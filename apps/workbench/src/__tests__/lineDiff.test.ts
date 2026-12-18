import { describe, expect, it } from 'vitest';
import { computeLineDiff, hasDiffChanges, summarizeDiff } from '../utils/lineDiff.js';

describe('computeLineDiff', () => {
  it('returns only unchanged lines when before and after match', () => {
    const source = ['<Box padding="space.400">', '  <Text>Ready</Text>', '</Box>'].join('\n');
    const diff = computeLineDiff(source, source);

    expect(hasDiffChanges(diff)).toBe(false);
    expect(summarizeDiff(diff)).toEqual({ added: 0, removed: 0 });
    expect(diff).toEqual([
      {
        type: 'unchanged',
        lineNumberBefore: 1,
        lineNumberAfter: 1,
        text: '<Box padding="space.400">',
      },
      { type: 'unchanged', lineNumberBefore: 2, lineNumberAfter: 2, text: '  <Text>Ready</Text>' },
      { type: 'unchanged', lineNumberBefore: 3, lineNumberAfter: 3, text: '</Box>' },
    ]);
  });

  it('tracks removed and added lines with accurate line numbers', () => {
    const before = [
      'export function Card() {',
      '  return (',
      '    <div className="p-4 bg-white">',
      '      <button type="button">Approve</button>',
      '    </div>',
      '  );',
      '}',
    ].join('\n');

    const after = [
      'export function Card() {',
      '  return (',
      '    <Box padding="space.400" backgroundColor="surface.primary">',
      '      <Button type="button">Approve</Button>',
      '    </Box>',
      '  );',
      '}',
    ].join('\n');

    const diff = computeLineDiff(before, after);
    expect(hasDiffChanges(diff)).toBe(true);
    expect(summarizeDiff(diff)).toEqual({ added: 3, removed: 3 });

    const changed = diff.filter((line) => line.type !== 'unchanged');
    expect(changed.map((line) => `${line.type}:${line.text.trim()}`)).toEqual([
      'removed:<div className="p-4 bg-white">',
      'removed:<button type="button">Approve</button>',
      'removed:</div>',
      'added:<Box padding="space.400" backgroundColor="surface.primary">',
      'added:<Button type="button">Approve</Button>',
      'added:</Box>',
    ]);
    expect(changed.map((line) => line.lineNumberBefore ?? line.lineNumberAfter)).toEqual([
      3, 4, 5, 3, 4, 5,
    ]);
  });

  it('normalizes CRLF line endings before diffing', () => {
    const diff = computeLineDiff('a\r\nb', 'a\nb');
    expect(hasDiffChanges(diff)).toBe(false);
    expect(diff).toHaveLength(2);
  });
});
