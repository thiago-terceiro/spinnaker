import {
  COLOR_CSS_VAR_MAP,
  ELEVATION_TOKENS,
  KEYLINE_TOKENS,
  RADIUS_TOKENS,
  type SemanticColorToken,
  SPACING_TOKENS,
  type SpacingToken,
  type SpinnakerThemeName,
  THEME_PALETTES,
  type TokenCategory,
  TYPOGRAPHY_TOKENS,
  WIDTH_FRACTION_TOKENS,
} from './tokens.js';

export interface ResolvedThemeTokenBundle {
  theme: SpinnakerThemeName;
  colors: Record<SemanticColorToken, string>;
  cssVariables: Record<string, string>;
  spacing: typeof SPACING_TOKENS;
  typography: typeof TYPOGRAPHY_TOKENS;
  radius: typeof RADIUS_TOKENS;
  elevation: typeof ELEVATION_TOKENS;
  keyline: typeof KEYLINE_TOKENS;
  width: typeof WIDTH_FRACTION_TOKENS;
}

export function resolveThemeTokens(
  theme: SpinnakerThemeName,
  category?: TokenCategory,
): Partial<ResolvedThemeTokenBundle> & { theme: SpinnakerThemeName } {
  const palette = THEME_PALETTES[theme];
  const cssVariables: Record<string, string> = {};
  for (const [token, value] of Object.entries(palette) as [SemanticColorToken, string][]) {
    cssVariables[COLOR_CSS_VAR_MAP[token]] = value;
  }

  if (!category) {
    return {
      theme,
      colors: palette,
      cssVariables,
      spacing: SPACING_TOKENS,
      typography: TYPOGRAPHY_TOKENS,
      radius: RADIUS_TOKENS,
      elevation: ELEVATION_TOKENS,
      keyline: KEYLINE_TOKENS,
      width: WIDTH_FRACTION_TOKENS,
    };
  }

  switch (category) {
    case 'color':
      return { theme, colors: palette, cssVariables };
    case 'spacing':
      return { theme, spacing: SPACING_TOKENS };
    case 'typography':
      return { theme, typography: TYPOGRAPHY_TOKENS };
    case 'radius':
      return { theme, radius: RADIUS_TOKENS };
    case 'elevation':
      return { theme, elevation: ELEVATION_TOKENS };
    case 'keyline':
      return { theme, keyline: KEYLINE_TOKENS };
    case 'width':
      return { theme, width: WIDTH_FRACTION_TOKENS };
  }
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const normalized = hex.trim().replace(/^#/, '');
  const full =
    normalized.length === 3
      ? normalized
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : normalized;

  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return null;
  }

  return [
    Number.parseInt(full.slice(0, 2), 16),
    Number.parseInt(full.slice(2, 4), 16),
    Number.parseInt(full.slice(4, 6), 16),
  ];
}

/**
 * Converts an sRGB channel in [0, 1] to linear-light sRGB using the WCAG 2.1/2.2 breakpoint (0.04045).
 */
export function linearizeSrgbChannel(srgb: number): number {
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  return (
    0.2126 * linearizeSrgbChannel(r / 255) +
    0.7152 * linearizeSrgbChannel(g / 255) +
    0.0722 * linearizeSrgbChannel(b / 255)
  );
}

/**
 * Computes WCAG 2.x relative contrast ratio between two hex colors (1.0 to 21.0).
 */
export function computeContrastRatio(foregroundHex: string, backgroundHex: string): number {
  const fg = parseHexRgb(foregroundHex);
  const bg = parseHexRgb(backgroundHex);
  if (!fg || !bg) {
    throw new Error(`Invalid hex color input: "${foregroundHex}" or "${backgroundHex}"`);
  }
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function findNearestColorToken(
  hex: string,
  theme: SpinnakerThemeName = 'modern-ledger',
  roleHint?: 'text' | 'surface' | 'accent' | 'border',
): { token: SemanticColorToken; hex: string; distance: number } {
  const target = parseHexRgb(hex);
  const palette = THEME_PALETTES[theme];

  if (!target) {
    return {
      token: roleHint === 'surface' ? 'surface.primary' : 'text.primary',
      hex: palette[roleHint === 'surface' ? 'surface.primary' : 'text.primary'],
      distance: Number.POSITIVE_INFINITY,
    };
  }

  let bestToken: SemanticColorToken = 'text.primary';
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const [token, candidateHex] of Object.entries(palette) as [SemanticColorToken, string][]) {
    if (roleHint && !token.startsWith(`${roleHint}.`)) {
      continue;
    }
    const rgb = parseHexRgb(candidateHex);
    if (!rgb) continue;
    const distance =
      (target[0] - rgb[0]) ** 2 + (target[1] - rgb[1]) ** 2 + (target[2] - rgb[2]) ** 2;
    if (distance < bestDistance) {
      bestDistance = distance;
      bestToken = token;
    }
  }

  return {
    token: bestToken,
    hex: palette[bestToken],
    distance: Math.round(Math.sqrt(bestDistance)),
  };
}

export function findNearestSpacingToken(pxValue: number): { token: SpacingToken; px: string } {
  let bestToken: SpacingToken = 'space.200';
  let bestDiff = Number.POSITIVE_INFINITY;

  for (const [token, rawPx] of Object.entries(SPACING_TOKENS) as [SpacingToken, string][]) {
    const numeric = Number.parseFloat(rawPx);
    const diff = Math.abs(pxValue - numeric);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestToken = token;
    }
  }

  return { token: bestToken, px: SPACING_TOKENS[bestToken] };
}
