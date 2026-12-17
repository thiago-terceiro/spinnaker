import { COLOR_CSS_VAR_MAP, type SemanticColorToken } from '@spinnaker/tokens';
import { describe, expect, it } from 'vitest';
import { analyzeComputedColorDuplicates, normalizeResolvedColor } from '../utils/colorGrouping.js';

const COLOR_ENTRIES = Object.entries(COLOR_CSS_VAR_MAP) as ReadonlyArray<
  readonly [SemanticColorToken, string]
>;

describe('colorGrouping', () => {
  it('normalizes equivalent CSS color representations while keeping distinct colors separate', () => {
    expect(normalizeResolvedColor('#fff')).toBe('#ffffff');
    expect(normalizeResolvedColor(' #FFF ')).toBe('#ffffff');
    expect(normalizeResolvedColor('rgb(255, 255, 255)')).toBe('#ffffff');
    expect(normalizeResolvedColor('rgba(255, 255, 255, 1)')).toBe('#ffffff');
    expect(normalizeResolvedColor('rgb(30 58 138)')).toBe('#1e3a8a');

    // Similar colors must never collapse into the same group
    expect(normalizeResolvedColor('#fefefe')).not.toBe(normalizeResolvedColor('#ffffff'));
    expect(normalizeResolvedColor('#1e3a8a')).not.toBe(normalizeResolvedColor('#1e3a5f'));
    expect(normalizeResolvedColor('rgba(30, 58, 138, 0.5)')).toBe('rgba(30, 58, 138, 0.5)');
  });

  it('groups only exact resolved colors and excludes unavailable values', () => {
    const analysis = analyzeComputedColorDuplicates(COLOR_ENTRIES, {
      'surface.primary': '#fff',
      'text.inverse': 'rgb(255, 255, 255)',
      'surface.canvas': '#fefefe',
      'text.accent': '#1e3a8a',
      'accent.primary': '#1E3A8A',
      'border.keyline': '',
    });

    expect(analysis.computedCount).toBe(5);
    expect(analysis.duplicateGroups).toEqual([
      {
        normalizedColor: '#ffffff',
        displayValue: '#ffffff',
        tokens: ['surface.primary', 'text.inverse'],
      },
      {
        normalizedColor: '#1e3a8a',
        displayValue: '#1e3a8a',
        tokens: ['text.accent', 'accent.primary'],
      },
    ]);

    expect(analysis.byToken['surface.primary']?.sharedWith).toEqual(['text.inverse']);
    expect(analysis.byToken['surface.canvas']?.sharedWith).toEqual([]);
    expect(analysis.byToken['border.keyline']).toBeUndefined();
    expect(analysis.byToken['text.primary']).toBeUndefined();
  });
});
