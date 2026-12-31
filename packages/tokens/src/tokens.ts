export type SpinnakerThemeName = 'modern-ledger' | 'classic-compat' | 'merchant-checkout';

export type SpacingToken =
  | 'space.0'
  | 'space.050'
  | 'space.100'
  | 'space.150'
  | 'space.200'
  | 'space.300'
  | 'space.400'
  | 'space.500'
  | 'space.600'
  | 'space.800'
  | 'space.1000'
  | 'space.1200';

export type SurfaceToken =
  | 'surface.canvas'
  | 'surface.primary'
  | 'surface.secondary'
  | 'surface.accentSubtle'
  | 'surface.successSubtle'
  | 'surface.warningSubtle'
  | 'surface.dangerSubtle';

export type TextColorToken =
  | 'text.primary'
  | 'text.secondary'
  | 'text.muted'
  | 'text.inverse'
  | 'text.accent'
  | 'text.success'
  | 'text.warning'
  | 'text.danger';

export type AccentColorToken =
  | 'accent.primary'
  | 'accent.primaryHover'
  | 'danger.primary'
  | 'danger.primaryHover';

export type BorderColorToken =
  | 'border.keyline'
  | 'border.strong'
  | 'border.focus'
  | 'border.accent'
  | 'border.danger';

export type SemanticColorToken =
  | SurfaceToken
  | TextColorToken
  | AccentColorToken
  | BorderColorToken;

export type RadiusToken = 'radius.none' | 'radius.sm' | 'radius.md' | 'radius.lg' | 'radius.pill';

export type ElevationToken = 'elevation.none' | 'elevation.xs' | 'elevation.sm' | 'elevation.md';

export type KeylineToken = 'none' | 'default' | 'strong' | 'accent' | 'danger';

export type WidthFractionToken = 'auto' | 'full' | '1/2' | '1/3' | '2/3' | '1/4' | '3/4';

export type TypographyToken = 'display' | 'heading' | 'subheading' | 'body' | 'caption' | 'mono';

export type FontFamilyToken = 'font.sans' | 'font.mono';

export interface ThemeFontPalette {
  'font.sans': string;
  'font.mono': string;
}

export type TokenCategory =
  | 'color'
  | 'spacing'
  | 'typography'
  | 'radius'
  | 'elevation'
  | 'keyline'
  | 'width';

export interface ThemeColorPalette {
  'surface.canvas': string;
  'surface.primary': string;
  'surface.secondary': string;
  'surface.accentSubtle': string;
  'surface.successSubtle': string;
  'surface.warningSubtle': string;
  'surface.dangerSubtle': string;
  'text.primary': string;
  'text.secondary': string;
  'text.muted': string;
  'text.inverse': string;
  'text.accent': string;
  'text.success': string;
  'text.warning': string;
  'text.danger': string;
  'accent.primary': string;
  'accent.primaryHover': string;
  'danger.primary': string;
  'danger.primaryHover': string;
  'border.keyline': string;
  'border.strong': string;
  'border.focus': string;
  'border.accent': string;
  'border.danger': string;
}

export const SPACING_TOKENS: Record<SpacingToken, string> = {
  'space.0': '0px',
  'space.050': '2px',
  'space.100': '4px',
  'space.150': '6px',
  'space.200': '8px',
  'space.300': '12px',
  'space.400': '16px',
  'space.500': '20px',
  'space.600': '24px',
  'space.800': '32px',
  'space.1000': '40px',
  'space.1200': '48px',
};

export const RADIUS_TOKENS: Record<RadiusToken, string> = {
  'radius.none': '0px',
  'radius.sm': '4px',
  'radius.md': '6px',
  'radius.lg': '10px',
  'radius.pill': '9999px',
};

export const ELEVATION_TOKENS: Record<ElevationToken, string> = {
  'elevation.none': 'none',
  'elevation.xs': '0 1px 2px 0 rgba(15, 23, 42, 0.04)',
  'elevation.sm': '0 1px 3px 0 rgba(15, 23, 42, 0.07), 0 1px 2px -1px rgba(15, 23, 42, 0.05)',
  'elevation.md': '0 4px 12px -2px rgba(15, 23, 42, 0.08), 0 2px 4px -2px rgba(15, 23, 42, 0.04)',
};

export const TYPOGRAPHY_TOKENS: Record<
  TypographyToken,
  {
    fontSize: string;
    lineHeight: string;
    fontWeight: number;
    letterSpacing: string;
    fontFamily: string;
  }
> = {
  display: {
    fontSize: '1.75rem',
    lineHeight: '2.25rem',
    fontWeight: 700,
    letterSpacing: '-0.025em',
    fontFamily: 'var(--sp-font-sans)',
  },
  heading: {
    fontSize: '1.25rem',
    lineHeight: '1.75rem',
    fontWeight: 600,
    letterSpacing: '-0.015em',
    fontFamily: 'var(--sp-font-sans)',
  },
  subheading: {
    fontSize: '1rem',
    lineHeight: '1.5rem',
    fontWeight: 600,
    letterSpacing: '-0.01em',
    fontFamily: 'var(--sp-font-sans)',
  },
  body: {
    fontSize: '0.875rem',
    lineHeight: '1.375rem',
    fontWeight: 400,
    letterSpacing: '0em',
    fontFamily: 'var(--sp-font-sans)',
  },
  caption: {
    fontSize: '0.8125rem',
    lineHeight: '1.25rem',
    fontWeight: 500,
    letterSpacing: '0.01em',
    fontFamily: 'var(--sp-font-sans)',
  },
  mono: {
    fontSize: '0.8125rem',
    lineHeight: '1.25rem',
    fontWeight: 500,
    letterSpacing: '0em',
    fontFamily: 'var(--sp-font-mono)',
  },
};

export const WIDTH_FRACTION_TOKENS: Record<WidthFractionToken, string> = {
  auto: 'auto',
  full: '100%',
  '1/2': '50%',
  '1/3': '33.3333%',
  '2/3': '66.6667%',
  '1/4': '25%',
  '3/4': '75%',
};

export const KEYLINE_TOKENS: Record<KeylineToken, string> = {
  none: 'none',
  default: '1px solid var(--sp-border-keyline)',
  strong: '1px solid var(--sp-border-strong)',
  accent: '1px solid var(--sp-border-accent)',
  danger: '1px solid var(--sp-border-danger)',
};

export const THEME_PALETTES: Record<SpinnakerThemeName, ThemeColorPalette> = {
  'modern-ledger': {
    'surface.canvas': '#f8fafc',
    'surface.primary': '#ffffff',
    'surface.secondary': '#f1f5f9',
    'surface.accentSubtle': '#e0ecff',
    'surface.successSubtle': '#e2f7ea',
    'surface.warningSubtle': '#fef3c7',
    'surface.dangerSubtle': '#fee2e2',
    'text.primary': '#0f172a',
    'text.secondary': '#1e293b',
    'text.muted': '#334155',
    'text.inverse': '#ffffff',
    'text.accent': '#1e3a8a',
    'text.success': '#0f4725',
    'text.warning': '#6b2f0b',
    'text.danger': '#691414',
    'accent.primary': '#1e3a8a',
    'accent.primaryHover': '#172554',
    'danger.primary': '#881313',
    'danger.primaryHover': '#691414',
    'border.keyline': '#cbd5e1',
    'border.strong': '#475569',
    'border.focus': '#1e3a8a',
    'border.accent': '#1e3a8a',
    'border.danger': '#881313',
  },
  'classic-compat': {
    'surface.canvas': '#f5f3ee',
    'surface.primary': '#fcfbf8',
    'surface.secondary': '#ebe7de',
    'surface.accentSubtle': '#e2e8f0',
    'surface.successSubtle': '#e2f7ea',
    'surface.warningSubtle': '#fef3c7',
    'surface.dangerSubtle': '#fee2e2',
    'text.primary': '#1c1917',
    'text.secondary': '#292524',
    'text.muted': '#3b3733',
    'text.inverse': '#ffffff',
    'text.accent': '#1e3a5f',
    'text.success': '#0f4725',
    'text.warning': '#6b2f0b',
    'text.danger': '#691414',
    'accent.primary': '#1e3a5f',
    'accent.primaryHover': '#152943',
    'danger.primary': '#881313',
    'danger.primaryHover': '#691414',
    'border.keyline': '#d6d3cd',
    'border.strong': '#57534e',
    'border.focus': '#1e3a5f',
    'border.accent': '#1e3a5f',
    'border.danger': '#881313',
  },
  'merchant-checkout': {
    'surface.canvas': '#f4f7f6',
    'surface.primary': '#ffffff',
    'surface.secondary': '#e8f0ed',
    'surface.accentSubtle': '#d1fae5',
    'surface.successSubtle': '#d1fae5',
    'surface.warningSubtle': '#fef3c7',
    'surface.dangerSubtle': '#fee2e2',
    'text.primary': '#0a1914',
    'text.secondary': '#172a23',
    'text.muted': '#1f3b31',
    'text.inverse': '#ffffff',
    'text.accent': '#064e3b',
    'text.success': '#064e3b',
    'text.warning': '#6b2f0b',
    'text.danger': '#691414',
    'accent.primary': '#064e3b',
    'accent.primaryHover': '#022c22',
    'danger.primary': '#881313',
    'danger.primaryHover': '#691414',
    'border.keyline': '#c7d6d0',
    'border.strong': '#4b635b',
    'border.focus': '#064e3b',
    'border.accent': '#064e3b',
    'border.danger': '#881313',
  },
};

export const SPINNAKER_THEMES: readonly SpinnakerThemeName[] = [
  'modern-ledger',
  'classic-compat',
  'merchant-checkout',
] as const;

export const COLOR_CSS_VAR_MAP: Record<SemanticColorToken, string> = {
  'surface.canvas': '--sp-surface-canvas',
  'surface.primary': '--sp-surface-primary',
  'surface.secondary': '--sp-surface-secondary',
  'surface.accentSubtle': '--sp-surface-accent-subtle',
  'surface.successSubtle': '--sp-surface-success-subtle',
  'surface.warningSubtle': '--sp-surface-warning-subtle',
  'surface.dangerSubtle': '--sp-surface-danger-subtle',
  'text.primary': '--sp-text-primary',
  'text.secondary': '--sp-text-secondary',
  'text.muted': '--sp-text-muted',
  'text.inverse': '--sp-text-inverse',
  'text.accent': '--sp-text-accent',
  'text.success': '--sp-text-success',
  'text.warning': '--sp-text-warning',
  'text.danger': '--sp-text-danger',
  'accent.primary': '--sp-accent-primary',
  'accent.primaryHover': '--sp-accent-primary-hover',
  'danger.primary': '--sp-danger-primary',
  'danger.primaryHover': '--sp-danger-primary-hover',
  'border.keyline': '--sp-border-keyline',
  'border.strong': '--sp-border-strong',
  'border.focus': '--sp-border-focus',
  'border.accent': '--sp-border-accent',
  'border.danger': '--sp-border-danger',
};

export const THEME_FONT_FAMILIES: Record<SpinnakerThemeName, ThemeFontPalette> = {
  'modern-ledger': {
    'font.sans': '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    'font.mono': '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  },
  'classic-compat': {
    'font.sans': '"IBM Plex Sans", "Segoe UI", Roboto, sans-serif',
    'font.mono': '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  },
  'merchant-checkout': {
    'font.sans': '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    'font.mono': '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  },
};

export const FONT_CSS_VAR_MAP: Record<FontFamilyToken, string> = {
  'font.sans': '--sp-font-sans',
  'font.mono': '--sp-font-mono',
};
