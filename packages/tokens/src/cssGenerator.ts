import { DEFAULT_TOKEN_REGISTRY, type TokenRegistryInput, validateTokenRegistry } from './utils.js';

export const GENERATED_THEMES_CSS_HEADER =
  '/* AUTO-GENERATED — DO NOT EDIT MANUALLY. Source: packages/tokens/src/tokens.ts */';

export function normalizeLineEndings(text: string): string {
  return text.replace(/\r\n/g, '\n');
}

function formatScaleDeclarations(scale: Record<string, string>): string[] {
  return Object.entries(scale).map(([token, value]) => {
    const cssVar = `--sp-${token.replace(/\./g, '-')}`;
    return `  ${cssVar}: ${value};`;
  });
}

function formatColorDeclarations(
  palette: Record<string, string>,
  colorCssVarMap: Record<string, string>,
): string[] {
  const surfaceLines: string[] = [];
  const textLines: string[] = [];
  const actionLines: string[] = [];
  const borderLines: string[] = [];
  const otherLines: string[] = [];

  for (const [token, cssVar] of Object.entries(colorCssVarMap)) {
    const value = palette[token];
    if (value === undefined) continue;
    const line = `  ${cssVar}: ${value};`;
    if (token.startsWith('surface.')) {
      surfaceLines.push(line);
    } else if (token.startsWith('text.')) {
      textLines.push(line);
    } else if (token.startsWith('accent.') || token.startsWith('danger.')) {
      actionLines.push(line);
    } else if (token.startsWith('border.')) {
      borderLines.push(line);
    } else {
      otherLines.push(line);
    }
  }

  const groups = [surfaceLines, textLines, actionLines, borderLines, otherLines].filter(
    (group) => group.length > 0,
  );
  return groups.flatMap((group, index) => (index === 0 ? group : ['', ...group]));
}

function formatFontDeclarations(
  fonts: Record<string, string>,
  fontCssVarMap: Record<string, string>,
): string[] {
  const lines: string[] = [];
  for (const [token, cssVar] of Object.entries(fontCssVarMap)) {
    const value = fonts[token];
    if (value === undefined) continue;
    lines.push(`  ${cssVar}: ${value};`);
  }
  return lines;
}

export function generateThemesCss(registry: TokenRegistryInput = DEFAULT_TOKEN_REGISTRY): string {
  const validation = validateTokenRegistry(registry);
  if (!validation.valid) {
    throw new Error(`Invalid token registry:\n- ${validation.errors.join('\n- ')}`);
  }

  const sections: string[] = [GENERATED_THEMES_CSS_HEADER];

  registry.themes.forEach((theme, index) => {
    const selector =
      index === 0
        ? `:root,\n[data-spinnaker-theme="${theme}"]`
        : `[data-spinnaker-theme="${theme}"]`;
    const fonts = registry.fontFamilies[theme] ?? {};
    const palette = registry.palettes[theme] ?? {};

    const bodyGroups: string[][] = [
      formatFontDeclarations(fonts, registry.fontCssVarMap),
      formatColorDeclarations(palette, registry.colorCssVarMap),
    ];

    if (index === 0) {
      const spacingLines = formatScaleDeclarations(registry.spacing);
      const radiusLines = formatScaleDeclarations(registry.radius);
      const elevationLines = formatScaleDeclarations(registry.elevation);
      if (spacingLines.length > 0) bodyGroups.push(spacingLines);
      if (radiusLines.length > 0) bodyGroups.push(radiusLines);
      if (elevationLines.length > 0) bodyGroups.push(elevationLines);
    }

    const body = bodyGroups
      .filter((group) => group.length > 0)
      .map((group) => group.join('\n'))
      .join('\n\n');

    sections.push(`${selector} {\n${body}\n}`);
  });

  sections.push(
    [
      '.sp-theme-scope {',
      '  color: var(--sp-text-primary);',
      '  font-family: var(--sp-font-sans);',
      '  box-sizing: border-box;',
      '}',
    ].join('\n'),
  );

  return `${sections.join('\n\n')}\n`;
}
