import {
  COLOR_CSS_VAR_MAP,
  ELEVATION_TOKENS,
  type ElevationToken,
  FONT_CSS_VAR_MAP,
  type FontFamilyToken,
  KEYLINE_TOKENS,
  RADIUS_TOKENS,
  type RadiusToken,
  type SemanticColorToken,
  SPACING_TOKENS,
  SPINNAKER_THEMES,
  type SpacingToken,
  type SpinnakerThemeName,
  THEME_FONT_FAMILIES,
  THEME_PALETTES,
  type TokenCategory,
  TYPOGRAPHY_TOKENS,
  WIDTH_FRACTION_TOKENS,
} from './tokens.js';

export interface TokenRegistryInput {
  themes: readonly string[];
  palettes: Record<string, Record<string, string>>;
  colorCssVarMap: Record<string, string>;
  fontFamilies: Record<string, Record<string, string>>;
  fontCssVarMap: Record<string, string>;
  spacing: Record<string, string>;
  radius: Record<string, string>;
  elevation: Record<string, string>;
}

export interface TokenValidationResult {
  valid: boolean;
  errors: string[];
}

export const DEFAULT_TOKEN_REGISTRY: TokenRegistryInput = {
  themes: SPINNAKER_THEMES,
  palettes: THEME_PALETTES as Record<SpinnakerThemeName, Record<SemanticColorToken, string>>,
  colorCssVarMap: COLOR_CSS_VAR_MAP as Record<SemanticColorToken, string>,
  fontFamilies: THEME_FONT_FAMILIES as unknown as Record<
    SpinnakerThemeName,
    Record<FontFamilyToken, string>
  >,
  fontCssVarMap: FONT_CSS_VAR_MAP as Record<FontFamilyToken, string>,
  spacing: SPACING_TOKENS as Record<SpacingToken, string>,
  radius: RADIUS_TOKENS as Record<RadiusToken, string>,
  elevation: ELEVATION_TOKENS as Record<ElevationToken, string>,
};

const CSS_VAR_NAME_REGEX = /^--sp-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const STRICT_HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;
const SPACING_KEY_REGEX = /^space\.[0-9]+$/;
const RADIUS_KEY_REGEX = /^radius\.[a-z0-9]+$/;
const ELEVATION_KEY_REGEX = /^elevation\.[a-z0-9]+$/;
const PX_VALUE_REGEX = /^\d+(?:\.\d+)?px$/;
const FORBIDDEN_CSS_VALUE_CHARS = /[;{}]/;

function validateExactKeys(
  label: string,
  actualKeys: readonly string[],
  expectedKeys: readonly string[],
  errors: string[],
): void {
  const actualSet = new Set(actualKeys);
  const expectedSet = new Set(expectedKeys);
  for (const key of expectedKeys) {
    if (!actualSet.has(key)) {
      errors.push(`${label}: missing required token "${key}"`);
    }
  }
  for (const key of actualKeys) {
    if (!expectedSet.has(key)) {
      errors.push(`${label}: unexpected token "${key}"`);
    }
  }
}

export function validateTokenRegistry(
  registry: TokenRegistryInput = DEFAULT_TOKEN_REGISTRY,
): TokenValidationResult {
  const errors: string[] = [];

  if (registry.themes.length === 0) {
    errors.push('themes: must define at least one theme');
  }

  const themeSet = new Set<string>();
  for (const theme of registry.themes) {
    if (!theme.trim() || FORBIDDEN_CSS_VALUE_CHARS.test(theme)) {
      errors.push(`themes: invalid theme name "${theme}"`);
    }
    if (themeSet.has(theme)) {
      errors.push(`themes: duplicate theme "${theme}"`);
    }
    themeSet.add(theme);
  }

  const seenCssVars = new Set<string>();
  for (const [label, cssVarMap] of [
    ['colorCssVarMap', registry.colorCssVarMap],
    ['fontCssVarMap', registry.fontCssVarMap],
  ] as const) {
    const entries = Object.entries(cssVarMap);
    if (entries.length === 0) {
      errors.push(`${label}: must define at least one CSS variable mapping`);
    }
    for (const [token, cssVar] of entries) {
      if (!CSS_VAR_NAME_REGEX.test(cssVar)) {
        errors.push(`${label}.${token}: invalid CSS custom property name "${cssVar}"`);
      }
      if (seenCssVars.has(cssVar)) {
        errors.push(`${label}.${token}: duplicate CSS custom property "${cssVar}"`);
      }
      seenCssVars.add(cssVar);
    }
  }

  const expectedColorKeys = Object.keys(registry.colorCssVarMap);
  const expectedFontKeys = Object.keys(registry.fontCssVarMap);

  for (const extraTheme of Object.keys(registry.palettes)) {
    if (!themeSet.has(extraTheme)) {
      errors.push(`palettes: unexpected theme "${extraTheme}"`);
    }
  }
  for (const extraTheme of Object.keys(registry.fontFamilies)) {
    if (!themeSet.has(extraTheme)) {
      errors.push(`fontFamilies: unexpected theme "${extraTheme}"`);
    }
  }

  for (const theme of themeSet) {
    const palette = registry.palettes[theme];
    if (!palette) {
      errors.push(`palettes: missing palette for theme "${theme}"`);
    } else {
      validateExactKeys(`palettes.${theme}`, Object.keys(palette), expectedColorKeys, errors);
      for (const [token, hex] of Object.entries(palette)) {
        if (!STRICT_HEX_COLOR_REGEX.test(hex)) {
          errors.push(`palettes.${theme}.${token}: invalid 6-digit hex color "${hex}"`);
        }
      }
    }

    const fonts = registry.fontFamilies[theme];
    if (!fonts) {
      errors.push(`fontFamilies: missing font definitions for theme "${theme}"`);
    } else {
      validateExactKeys(`fontFamilies.${theme}`, Object.keys(fonts), expectedFontKeys, errors);
      for (const [token, value] of Object.entries(fonts)) {
        if (!value.trim() || FORBIDDEN_CSS_VALUE_CHARS.test(value)) {
          errors.push(`fontFamilies.${theme}.${token}: invalid font-family value "${value}"`);
        }
      }
    }
  }

  for (const [token, value] of Object.entries(registry.spacing)) {
    if (!SPACING_KEY_REGEX.test(token)) {
      errors.push(`spacing: invalid token key "${token}"`);
    }
    if (!PX_VALUE_REGEX.test(value)) {
      errors.push(`spacing.${token}: invalid px value "${value}"`);
    }
  }

  for (const [token, value] of Object.entries(registry.radius)) {
    if (!RADIUS_KEY_REGEX.test(token)) {
      errors.push(`radius: invalid token key "${token}"`);
    }
    if (!PX_VALUE_REGEX.test(value)) {
      errors.push(`radius.${token}: invalid px value "${value}"`);
    }
  }

  for (const [token, value] of Object.entries(registry.elevation)) {
    if (!ELEVATION_KEY_REGEX.test(token)) {
      errors.push(`elevation: invalid token key "${token}"`);
    }
    if (!value.trim() || FORBIDDEN_CSS_VALUE_CHARS.test(value)) {
      errors.push(`elevation.${token}: invalid elevation value "${value}"`);
    }
  }

  return { valid: errors.length === 0, errors };
}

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
  return (lighter + 0.05) / (darker + 0.05);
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
