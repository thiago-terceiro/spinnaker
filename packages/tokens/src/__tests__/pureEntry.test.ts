// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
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

  it('resolves @spinnaker/tokens and @spinnaker/tokens/react against built artifacts without React on root', () => {
    const pkgJson = JSON.parse(readFileSync(resolve(PKG_ROOT, 'package.json'), 'utf8')) as {
      exports: {
        '.': { import: string; types: string };
        './react': { import: string; types: string };
        './styles.css': string;
      };
      peerDependenciesMeta?: { react?: { optional?: boolean } };
    };

    const rootEntry = resolve(PKG_ROOT, pkgJson.exports['.'].import);
    const rootTypes = resolve(PKG_ROOT, pkgJson.exports['.'].types);
    const reactEntry = resolve(PKG_ROOT, pkgJson.exports['./react'].import);
    const reactTypes = resolve(PKG_ROOT, pkgJson.exports['./react'].types);
    const stylesEntry = resolve(PKG_ROOT, pkgJson.exports['./styles.css']);

    for (const filePath of [rootEntry, rootTypes, reactEntry, reactTypes, stylesEntry]) {
      expect(existsSync(filePath), `Expected built artifact at ${filePath}`).toBe(true);
    }
    expect(pkgJson.peerDependenciesMeta?.react?.optional).toBe(true);

    const rootDts = readFileSync(rootTypes, 'utf8');
    const reactDts = readFileSync(reactTypes, 'utf8');
    expect(rootDts).not.toMatch(/from\s+['"]react/);
    expect(rootDts).toContain('computeContrastRatio');
    expect(rootDts).toContain('resolveThemeTokens');
    expect(reactDts).toContain('SpinnakerThemeProvider');
    expect(reactDts).toContain('useSpinnakerTheme');

    const rootCheckScript = [
      "import { registerHooks } from 'node:module';",
      "import { fileURLToPath } from 'node:url';",
      "registerHooks({ resolve(s, c, next) { if (s === 'react' || s.startsWith('react/')) throw new Error('FORBIDDEN_REACT_IMPORT: ' + s); return next(s, c); } });",
      "const resolvedPath = fileURLToPath(import.meta.resolve('@spinnaker/tokens'));",
      "const mod = await import('@spinnaker/tokens');",
      'console.log(JSON.stringify({',
      '  resolvedPath,',
      '  keys: Object.keys(mod).sort(),',
      "  hasProvider: 'SpinnakerThemeProvider' in mod,",
      "  hasHook: 'useSpinnakerTheme' in mod,",
      "  accent: mod.resolveThemeTokens('modern-ledger', 'color').colors['accent.primary'],",
      "  nearThree: mod.computeContrastRatio('#959595', '#ffffff'),",
      '}));',
    ].join('\n');

    const rootStdout = execFileSync(
      process.execPath,
      ['--input-type=module', '-e', rootCheckScript],
      {
        cwd: PKG_ROOT,
        encoding: 'utf8',
      },
    );
    const rootParsed = JSON.parse(rootStdout) as {
      resolvedPath: string;
      keys: string[];
      hasProvider: boolean;
      hasHook: boolean;
      accent: string;
      nearThree: number;
    };

    expect(resolve(rootParsed.resolvedPath)).toBe(rootEntry);
    expect(rootParsed.hasProvider).toBe(false);
    expect(rootParsed.hasHook).toBe(false);
    expect(rootParsed.keys).toContain('computeContrastRatio');
    expect(rootParsed.keys).toContain('resolveThemeTokens');
    expect(rootParsed.accent).toBe('#1e3a8a');
    expect(rootParsed.nearThree).toBeLessThan(3);

    const reactCheckScript = [
      "import { fileURLToPath } from 'node:url';",
      "const resolvedPath = fileURLToPath(import.meta.resolve('@spinnaker/tokens/react'));",
      "const mod = await import('@spinnaker/tokens/react');",
      'console.log(JSON.stringify({',
      '  resolvedPath,',
      '  keys: Object.keys(mod).sort(),',
      '  providerType: typeof mod.SpinnakerThemeProvider,',
      '  hookType: typeof mod.useSpinnakerTheme,',
      '}));',
    ].join('\n');

    const reactStdout = execFileSync(
      process.execPath,
      ['--input-type=module', '-e', reactCheckScript],
      {
        cwd: PKG_ROOT,
        encoding: 'utf8',
      },
    );
    const reactParsed = JSON.parse(reactStdout) as {
      resolvedPath: string;
      keys: string[];
      providerType: string;
      hookType: string;
    };

    expect(resolve(reactParsed.resolvedPath)).toBe(reactEntry);
    expect(reactParsed.keys).toEqual(['SpinnakerThemeProvider', 'useSpinnakerTheme']);
    expect(reactParsed.providerType).toBe('function');
    expect(reactParsed.hookType).toBe('function');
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
