import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  computeContrastRatio,
  DEFAULT_TOKEN_REGISTRY,
  FONT_CSS_VAR_MAP,
  findNearestColorToken,
  findNearestSpacingToken,
  generateThemesCss,
  linearizeSrgbChannel,
  resolveThemeTokens,
  SPINNAKER_THEMES,
  THEME_FONT_FAMILIES,
  THEME_PALETTES,
  type TokenRegistryInput,
  validateTokenRegistry,
} from '../index.js';
import { SpinnakerThemeProvider, useSpinnakerTheme } from '../react.js';

function ThemeReader({ testId }: { testId: string }) {
  const { theme, mode } = useSpinnakerTheme();
  return <span data-testid={testId}>{`${theme}:${mode}`}</span>;
}

describe('@spinnaker/tokens', () => {
  it('enforces WCAG 2.2 Level AAA (>= 7.0:1) contrast on defined text/surface pairs across all 3 themes', () => {
    for (const theme of SPINNAKER_THEMES) {
      const p = THEME_PALETTES[theme];

      expect(computeContrastRatio(p['text.primary'], p['surface.canvas'])).toBeGreaterThanOrEqual(
        7.0,
      );
      expect(computeContrastRatio(p['text.primary'], p['surface.primary'])).toBeGreaterThanOrEqual(
        7.0,
      );
      expect(
        computeContrastRatio(p['text.primary'], p['surface.secondary']),
      ).toBeGreaterThanOrEqual(7.0);
      expect(
        computeContrastRatio(p['text.secondary'], p['surface.primary']),
      ).toBeGreaterThanOrEqual(7.0);
      expect(
        computeContrastRatio(p['text.secondary'], p['surface.secondary']),
      ).toBeGreaterThanOrEqual(7.0);
      expect(computeContrastRatio(p['text.muted'], p['surface.primary'])).toBeGreaterThanOrEqual(
        7.0,
      );
      expect(computeContrastRatio(p['text.muted'], p['surface.secondary'])).toBeGreaterThanOrEqual(
        7.0,
      );

      expect(computeContrastRatio(p['text.accent'], p['surface.primary'])).toBeGreaterThanOrEqual(
        7.0,
      );
      expect(
        computeContrastRatio(p['text.accent'], p['surface.accentSubtle']),
      ).toBeGreaterThanOrEqual(7.0);
      expect(
        computeContrastRatio(p['text.success'], p['surface.successSubtle']),
      ).toBeGreaterThanOrEqual(7.0);
      expect(
        computeContrastRatio(p['text.warning'], p['surface.warningSubtle']),
      ).toBeGreaterThanOrEqual(7.0);
      expect(
        computeContrastRatio(p['text.danger'], p['surface.dangerSubtle']),
      ).toBeGreaterThanOrEqual(7.0);

      expect(computeContrastRatio(p['text.inverse'], p['accent.primary'])).toBeGreaterThanOrEqual(
        7.0,
      );
      expect(computeContrastRatio(p['text.inverse'], p['danger.primary'])).toBeGreaterThanOrEqual(
        7.0,
      );
    }
  });

  it('enforces WCAG 1.4.11 (>= 3.0:1) contrast on interactive UI border tokens across all 3 themes', () => {
    const uiBorders = ['border.strong', 'border.focus', 'border.accent', 'border.danger'] as const;
    const surfaces = ['surface.primary', 'surface.canvas', 'surface.secondary'] as const;

    for (const theme of SPINNAKER_THEMES) {
      const p = THEME_PALETTES[theme];
      for (const borderToken of uiBorders) {
        for (const surfaceToken of surfaces) {
          expect(
            computeContrastRatio(p[borderToken], p[surfaceToken]),
            `${theme}: ${borderToken} on ${surfaceToken}`,
          ).toBeGreaterThanOrEqual(3.0);
        }
      }
    }
  });

  it('uses the WCAG 2.1/2.2 sRGB linearization breakpoint 0.04045 rather than legacy 0.03928', () => {
    expect(linearizeSrgbChannel(0.03928)).toBeCloseTo(0.03928 / 12.92, 10);
    // 0.04 lies between 0.03928 and 0.04045, so it must take the linear branch (0.04 / 12.92)
    expect(linearizeSrgbChannel(0.04)).toBeCloseTo(0.04 / 12.92, 10);
    expect(linearizeSrgbChannel(0.04045)).toBeCloseTo(0.04045 / 12.92, 10);
    expect(linearizeSrgbChannel(0.04046)).toBeCloseTo(((0.04046 + 0.055) / 1.055) ** 2.4, 10);
    expect(computeContrastRatio('#0a0a0a', '#ffffff')).toBeGreaterThan(19.0);
  });

  it('preserves floating-point precision in computeContrastRatio without rounding up near 3:1', () => {
    const nearThreeGray = computeContrastRatio('#959595', '#ffffff');
    expect(nearThreeGray).toBeGreaterThan(2.995);
    expect(nearThreeGray).toBeLessThan(3.0);
    expect(nearThreeGray.toFixed(2)).toBe('3.00');

    const closerToThree = computeContrastRatio('#9494a0', '#ffffff');
    expect(closerToThree).toBeGreaterThan(2.998);
    expect(closerToThree).toBeLessThan(3.0);
  });

  it('resolves theme tokens and CSS variables cleanly by category', () => {
    const full = resolveThemeTokens('merchant-checkout');
    expect(full.colors?.['accent.primary']).toBe('#064e3b');
    expect(full.cssVariables?.['--sp-accent-primary']).toBe('#064e3b');

    const spacingOnly = resolveThemeTokens('classic-compat', 'spacing');
    expect(spacingOnly.spacing?.['space.400']).toBe('16px');
    expect(spacingOnly.colors).toBeUndefined();
  });

  it('finds nearest semantic color and spacing tokens for hardcoded values', () => {
    const blurpleSuggestion = findNearestColorToken('#635bff', 'modern-ledger', 'accent');
    expect(blurpleSuggestion.token).toBe('accent.primary');

    const spacingSuggestion = findNearestSpacingToken(15);
    expect(spacingSuggestion.token).toBe('space.400');
  });

  it('scopes subtree themes independently via @spinnaker/tokens/react without leaking', () => {
    render(
      <SpinnakerThemeProvider mode="subtree" theme="modern-ledger" data-testid="outer-scope">
        <ThemeReader testId="outer-reader" />
        <SpinnakerThemeProvider mode="subtree" theme="classic-compat" data-testid="inner-classic">
          <ThemeReader testId="classic-reader" />
        </SpinnakerThemeProvider>
        <SpinnakerThemeProvider
          mode="subtree"
          theme="merchant-checkout"
          data-testid="inner-checkout"
        >
          <ThemeReader testId="checkout-reader" />
        </SpinnakerThemeProvider>
      </SpinnakerThemeProvider>,
    );

    expect(screen.getByTestId('outer-scope').getAttribute('data-spinnaker-theme')).toBe(
      'modern-ledger',
    );
    expect(screen.getByTestId('inner-classic').getAttribute('data-spinnaker-theme')).toBe(
      'classic-compat',
    );
    expect(screen.getByTestId('inner-checkout').getAttribute('data-spinnaker-theme')).toBe(
      'merchant-checkout',
    );

    expect(screen.getByTestId('outer-reader').textContent).toBe('modern-ledger:subtree');
    expect(screen.getByTestId('classic-reader').textContent).toBe('classic-compat:subtree');
    expect(screen.getByTestId('checkout-reader').textContent).toBe('merchant-checkout:subtree');
  });

  it('preserves canonical font-family tokens including IBM Plex Sans in classic-compat', () => {
    expect(FONT_CSS_VAR_MAP).toEqual({
      'font.sans': '--sp-font-sans',
      'font.mono': '--sp-font-mono',
    });
    expect(THEME_FONT_FAMILIES['modern-ledger']['font.sans']).toBe(
      '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    );
    expect(THEME_FONT_FAMILIES['classic-compat']['font.sans']).toBe(
      '"IBM Plex Sans", "Segoe UI", Roboto, sans-serif',
    );
    expect(THEME_FONT_FAMILIES['merchant-checkout']['font.sans']).toBe(
      '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    );
    for (const theme of SPINNAKER_THEMES) {
      expect(THEME_FONT_FAMILIES[theme]['font.mono']).toBe(
        '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      );
    }
  });

  it('validates canonical token registry and rejects malformed or incomplete registries', () => {
    expect(validateTokenRegistry(DEFAULT_TOKEN_REGISTRY)).toEqual({ valid: true, errors: [] });

    const cloneRegistry = (): TokenRegistryInput => ({
      themes: [...DEFAULT_TOKEN_REGISTRY.themes],
      palettes: Object.fromEntries(
        Object.entries(DEFAULT_TOKEN_REGISTRY.palettes).map(([theme, palette]) => [
          theme,
          { ...palette },
        ]),
      ),
      colorCssVarMap: { ...DEFAULT_TOKEN_REGISTRY.colorCssVarMap },
      fontFamilies: Object.fromEntries(
        Object.entries(DEFAULT_TOKEN_REGISTRY.fontFamilies).map(([theme, fonts]) => [
          theme,
          { ...fonts },
        ]),
      ),
      fontCssVarMap: { ...DEFAULT_TOKEN_REGISTRY.fontCssVarMap },
      spacing: { ...DEFAULT_TOKEN_REGISTRY.spacing },
      radius: { ...DEFAULT_TOKEN_REGISTRY.radius },
      elevation: { ...DEFAULT_TOKEN_REGISTRY.elevation },
    });

    const badHex = cloneRegistry();
    const modernPalette = badHex.palettes['modern-ledger'];
    if (modernPalette) modernPalette['accent.primary'] = 'rgb(30, 58, 138)';
    expect(validateTokenRegistry(badHex).valid).toBe(false);
    expect(() => generateThemesCss(badHex)).toThrow(/invalid 6-digit hex color/);

    const badCssVar = cloneRegistry();
    badCssVar.colorCssVarMap['accent.primary'] = '--bad-prefix-accent';
    expect(validateTokenRegistry(badCssVar).valid).toBe(false);
    expect(() => generateThemesCss(badCssVar)).toThrow(/invalid CSS custom property name/);

    const badSpacing = cloneRegistry();
    badSpacing.spacing['space.400'] = '1rem';
    expect(validateTokenRegistry(badSpacing).valid).toBe(false);
    expect(() => generateThemesCss(badSpacing)).toThrow(/invalid px value/);

    const badRadius = cloneRegistry();
    badRadius.radius['radius.md'] = 'auto';
    expect(validateTokenRegistry(badRadius).valid).toBe(false);
    expect(() => generateThemesCss(badRadius)).toThrow(/invalid px value/);

    const missingThemePalette = cloneRegistry();
    delete missingThemePalette.palettes['classic-compat'];
    expect(validateTokenRegistry(missingThemePalette).valid).toBe(false);
    expect(() => generateThemesCss(missingThemePalette)).toThrow(
      /missing palette for theme "classic-compat"/,
    );

    const missingFont = cloneRegistry();
    const checkoutFonts = missingFont.fontFamilies['merchant-checkout'];
    if (checkoutFonts) delete checkoutFonts['font.sans'];
    expect(validateTokenRegistry(missingFont).valid).toBe(false);
    expect(() => generateThemesCss(missingFont)).toThrow(/missing required token "font\.sans"/);

    const emptyFont = cloneRegistry();
    const ledgerFonts = emptyFont.fontFamilies['modern-ledger'];
    if (ledgerFonts) ledgerFonts['font.mono'] = '   ';
    expect(validateTokenRegistry(emptyFont).valid).toBe(false);
    expect(() => generateThemesCss(emptyFont)).toThrow(/invalid font-family value/);
  });
});
