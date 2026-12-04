// @vitest-environment node
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import * as pureTokens from '../index.js';
import {
  COLOR_CSS_VAR_MAP,
  ELEVATION_TOKENS,
  RADIUS_TOKENS,
  resolveThemeTokens,
  type SemanticColorToken,
  SPACING_TOKENS,
  SPINNAKER_THEMES,
  THEME_PALETTES,
} from '../index.js';

const THIS_DIR = dirname(fileURLToPath(import.meta.url));
const PKG_ROOT = resolve(THIS_DIR, '../..');

function extractCssThemeBlocks(cssText: string): Map<string, Record<string, string>> {
  const blocks = new Map<string, Record<string, string>>();
  const blockRegex = /([^{}]+)\{([^{}]+)\}/g;
  for (const match of cssText.matchAll(blockRegex)) {
    const selector = (match[1] ?? '').trim();
    const body = match[2] ?? '';
    const vars: Record<string, string> = {};
    for (const line of body.split(';')) {
      const colonIdx = line.indexOf(':');
      if (colonIdx === -1) continue;
      const prop = line.slice(0, colonIdx).trim();
      const val = line.slice(colonIdx + 1).trim();
      if (prop.startsWith('--sp-')) {
        vars[prop] = val;
      }
    }
    blocks.set(selector, vars);
  }
  return blocks;
}

describe('@spinnaker/tokens pure entrypoint & package exports', () => {
  it('exposes pure token APIs without React adapter symbols', () => {
    const exportedKeys = Object.keys(pureTokens);
    expect(exportedKeys).toContain('resolveThemeTokens');
    expect(exportedKeys).toContain('computeContrastRatio');
    expect(exportedKeys).toContain('linearizeSrgbChannel');
    expect(exportedKeys).toContain('findNearestColorToken');
    expect(exportedKeys).toContain('findNearestSpacingToken');
    expect(exportedKeys).not.toContain('SpinnakerThemeProvider');
    expect(exportedKeys).not.toContain('useSpinnakerTheme');

    const resolved = resolveThemeTokens('modern-ledger', 'color');
    expect(resolved.colors?.['accent.primary']).toBe('#1e3a8a');
  });

  it('declares ., ./react, and ./styles.css exports cleanly in package.json', () => {
    const pkgJson = JSON.parse(readFileSync(resolve(PKG_ROOT, 'package.json'), 'utf8')) as {
      exports: Record<string, unknown>;
      peerDependenciesMeta?: { react?: { optional?: boolean } };
    };

    expect(pkgJson.exports['.']).toEqual({
      types: './dist/index.d.ts',
      import: './dist/index.js',
    });
    expect(pkgJson.exports['./react']).toEqual({
      types: './dist/react.d.ts',
      import: './dist/react.js',
    });
    expect(pkgJson.exports['./styles.css']).toBe('./src/styles/themes.css');
    expect(pkgJson.peerDependenciesMeta?.react?.optional).toBe(true);
  });

  it('maintains 100% key/value parity between tokens.ts and styles/themes.css', () => {
    const css = readFileSync(resolve(PKG_ROOT, 'src/styles/themes.css'), 'utf8');
    const blocks = extractCssThemeBlocks(css);

    const modernBlock =
      blocks.get(':root,\n[data-spinnaker-theme="modern-ledger"]') ??
      blocks.get(':root,\r\n[data-spinnaker-theme="modern-ledger"]') ??
      Array.from(blocks.entries()).find(([sel]) => sel.includes('modern-ledger'))?.[1];

    expect(modernBlock).toBeDefined();
    if (!modernBlock) return;

    for (const [token, px] of Object.entries(SPACING_TOKENS)) {
      const cssVar = `--sp-${token.replace('.', '-')}`;
      expect(modernBlock[cssVar]).toBe(px);
    }
    for (const [token, radius] of Object.entries(RADIUS_TOKENS)) {
      const cssVar = `--sp-${token.replace('.', '-')}`;
      expect(modernBlock[cssVar]).toBe(radius);
    }
    for (const [token, shadow] of Object.entries(ELEVATION_TOKENS)) {
      const cssVar = `--sp-${token.replace('.', '-')}`;
      expect(modernBlock[cssVar]).toBe(shadow);
    }

    for (const theme of SPINNAKER_THEMES) {
      const block = Array.from(blocks.entries()).find(([sel]) => sel.includes(theme))?.[1];
      expect(block, `Missing CSS block for theme ${theme}`).toBeDefined();
      if (!block) continue;

      const palette = THEME_PALETTES[theme];
      for (const [token, hex] of Object.entries(palette) as [SemanticColorToken, string][]) {
        const cssVar = COLOR_CSS_VAR_MAP[token];
        expect(block[cssVar], `${theme} -> ${cssVar}`).toBe(hex);
      }
    }
  });
});
