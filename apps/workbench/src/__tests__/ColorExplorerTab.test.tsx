import {
  COLOR_CSS_VAR_MAP,
  type SemanticColorToken,
  SPINNAKER_THEMES,
  THEME_PALETTES,
} from '@spinnaker/tokens';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App.js';
import { I18nProvider } from '../i18n/I18nContext.js';
import enCatalog from '../i18n/locales/en.json';
import esCatalog from '../i18n/locales/es.json';
import ptBrCatalog from '../i18n/locales/pt-BR.json';
import { ColorExplorerTab } from '../tabs/ColorExplorerTab.js';

function renderExplorer() {
  return render(
    <I18nProvider>
      <ColorExplorerTab />
    </I18nProvider>,
  );
}

function mockComputedStylesFromPalettes() {
  const varToToken = new Map<string, SemanticColorToken>(
    (Object.entries(COLOR_CSS_VAR_MAP) as Array<[SemanticColorToken, string]>).map(
      ([token, cssVar]) => [cssVar, token],
    ),
  );

  return vi.spyOn(window, 'getComputedStyle').mockImplementation((element) => {
    const themeAttr = element.getAttribute('data-spinnaker-theme');
    const theme =
      themeAttr === 'classic-compat' || themeAttr === 'merchant-checkout'
        ? themeAttr
        : 'modern-ledger';
    const palette = THEME_PALETTES[theme];
    return {
      getPropertyValue: (prop: string) => {
        const token = varToToken.get(prop);
        return token ? palette[token] : '';
      },
    } as CSSStyleDeclaration;
  });
}

describe('ColorExplorerTab', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('renders dynamic token count from COLOR_CSS_VAR_MAP and all three themes', () => {
    renderExplorer();

    const expectedCount = Object.keys(COLOR_CSS_VAR_MAP).length;
    expect(
      screen.getByText(new RegExp(`Inspect all ${expectedCount} semantic color tokens`)),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: `Semantic Color Tokens (${expectedCount})` }),
    ).toBeInTheDocument();

    const scope = screen.getByTestId('color-explorer-scope');
    expect(scope.getAttribute('data-spinnaker-theme')).toBe('modern-ledger');
    expect(screen.getByTestId('color-explorer-active-theme').textContent).toContain(
      'modern-ledger',
    );

    for (const theme of SPINNAKER_THEMES) {
      const btn = screen.getByRole('button', { name: theme });
      fireEvent.click(btn);
      expect(btn.getAttribute('aria-pressed')).toBe('true');
      expect(scope.getAttribute('data-spinnaker-theme')).toBe(theme);
      expect(screen.getByTestId('color-explorer-active-theme').textContent).toContain(theme);
    }
  });

  it('renders all 24 exported color tokens with exact semantic names and CSS variable mappings', () => {
    renderExplorer();

    const entries = Object.entries(COLOR_CSS_VAR_MAP);
    expect(entries).toHaveLength(24);
    expect(screen.getAllByTestId(/^token-row-/)).toHaveLength(24);

    for (const [token, cssVar] of entries) {
      const row = screen.getByTestId(`token-row-${token}`);
      expect(row.textContent).toContain(token);
      expect(row.textContent).toContain(cssVar);
      expect(row.querySelector(`[data-css-var="${cssVar}"]`)).not.toBeNull();
    }
  });

  it('reads resolved CSS custom properties via window.getComputedStyle across all three themes', () => {
    const computedSpy = mockComputedStylesFromPalettes();

    renderExplorer();
    expect(computedSpy).toHaveBeenCalled();

    expect(screen.getByTestId('token-value-accent.primary').textContent).toBe('#1e3a8a');
    expect(screen.getByTestId('token-value-surface.canvas').textContent).toBe('#f8fafc');
    expect(
      screen
        .getByTestId('token-value-accent.primary')
        .closest('td')
        ?.getAttribute('data-value-source'),
    ).toBe('computed');

    fireEvent.click(screen.getByRole('button', { name: 'classic-compat' }));
    expect(screen.getByTestId('token-value-accent.primary').textContent).toBe('#1e3a5f');
    expect(screen.getByTestId('token-value-surface.canvas').textContent).toBe('#f5f3ee');

    fireEvent.click(screen.getByRole('button', { name: 'merchant-checkout' }));
    expect(screen.getByTestId('token-value-accent.primary').textContent).toBe('#064e3b');
    expect(screen.getByTestId('token-value-surface.canvas').textContent).toBe('#f4f7f6');
  });

  it('analyzes duplicate computed colors per theme and updates token relationships across theme switches', () => {
    mockComputedStylesFromPalettes();

    renderExplorer();

    // modern-ledger: #ffffff (2), #1e3a8a (4), #691414 (2), #881313 (2) -> 4 shared groups
    expect(screen.getAllByTestId(/^shared-group-/)).toHaveLength(4);
    expect(screen.getByTestId('shared-group-#ffffff').textContent).toContain('surface.primary');
    expect(screen.getByTestId('shared-group-#ffffff').textContent).toContain('text.inverse');

    // Select surface.primary -> matches text.inverse in modern-ledger
    const surfacePrimaryBtn = screen.getByRole('button', { name: 'surface.primary' });
    fireEvent.click(surfacePrimaryBtn);
    expect(surfacePrimaryBtn.getAttribute('aria-pressed')).toBe('true');

    const relation = screen.getByTestId('color-explorer-relationship');
    expect(relation.textContent).toContain('Semantic Relationship: surface.primary');
    expect(relation.textContent).toContain('#ffffff');
    expect(relation.textContent).toContain('text.inverse');
    expect(screen.getByTestId('token-row-text.inverse').getAttribute('data-active')).toBe('true');

    // Switch to classic-compat: surface.primary is #fcfbf8 (unique), 3 shared groups total
    fireEvent.click(screen.getByRole('button', { name: 'classic-compat' }));
    expect(screen.getAllByTestId(/^shared-group-/)).toHaveLength(3);
    expect(relation.textContent).toContain(
      'Resolves to #fcfbf8. No other tokens share this computed color in classic-compat.',
    );
    expect(screen.getByTestId('token-row-text.inverse').getAttribute('data-active')).toBeNull();

    // Switch to merchant-checkout: 5 shared groups, surface.primary matches text.inverse again
    fireEvent.click(screen.getByRole('button', { name: 'merchant-checkout' }));
    expect(screen.getAllByTestId(/^shared-group-/)).toHaveLength(5);
    expect(relation.textContent).toContain('text.inverse');

    // Select text.accent in merchant-checkout -> shares #064e3b with 4 peers (including text.success)
    const textAccentBtn = screen.getByRole('button', { name: 'text.accent' });
    fireEvent.click(textAccentBtn);
    expect(screen.getAllByTestId('relationship-peer')).toHaveLength(4);
    expect(screen.getByTestId('color-explorer-relationship').textContent).toContain('text.success');

    // Clear selection restores keyboard focus to the initiating token button
    const clearBtn = screen.getByRole('button', { name: 'Clear selection' });
    clearBtn.focus();
    fireEvent.click(clearBtn);
    expect(screen.queryByTestId('color-explorer-relationship')).toBeNull();
    expect(textAccentBtn.getAttribute('aria-pressed')).toBe('false');
    expect(textAccentBtn).toHaveFocus();

    // Toggle-deselect still clears selection without breaking normal selection
    fireEvent.click(textAccentBtn);
    expect(screen.getByTestId('color-explorer-relationship')).toBeInTheDocument();
    expect(textAccentBtn.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(textAccentBtn);
    expect(screen.queryByTestId('color-explorer-relationship')).toBeNull();
    expect(textAccentBtn.getAttribute('aria-pressed')).toBe('false');
  });

  it('restores focus to the initiating token button even after switching themes before clearing', () => {
    mockComputedStylesFromPalettes();
    renderExplorer();

    const surfacePrimaryBtn = screen.getByRole('button', { name: 'surface.primary' });
    fireEvent.click(surfacePrimaryBtn);
    expect(screen.getByTestId('color-explorer-relationship')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'classic-compat' }));
    expect(screen.getByTestId('color-explorer-relationship').textContent).toContain(
      'No other tokens share this computed color in classic-compat.',
    );

    const clearBtn = screen.getByRole('button', { name: 'Clear selection' });
    clearBtn.focus();
    fireEvent.click(clearBtn);
    expect(screen.queryByTestId('color-explorer-relationship')).toBeNull();
    expect(surfacePrimaryBtn.getAttribute('aria-pressed')).toBe('false');
    expect(surfacePrimaryBtn).toHaveFocus();
  });

  it('surfaces unavailable state for values, shared groups, and relationships when CSS computation is empty', () => {
    vi.spyOn(window, 'getComputedStyle').mockImplementation(
      () =>
        ({
          getPropertyValue: (_prop: string) => '',
        }) as CSSStyleDeclaration,
    );

    renderExplorer();

    const canvasCell = screen.getByTestId('token-value-surface.canvas').closest('td');
    expect(canvasCell?.getAttribute('data-value-source')).toBe('unavailable');
    expect(screen.getByTestId('token-value-surface.canvas').textContent).toBe('Unavailable');
    expect(screen.getByTestId('token-value-surface.canvas').textContent).not.toContain('#f8fafc');

    expect(screen.queryAllByTestId(/^shared-group-/)).toHaveLength(0);
    expect(screen.getByTestId('color-explorer-shared-values').textContent).toContain(
      'Shared-value analysis requires browser-computed CSS values.',
    );

    fireEvent.click(screen.getByRole('button', { name: 'surface.canvas' }));
    expect(screen.getByTestId('color-explorer-relationship').textContent).toContain(
      'Computed CSS value for surface.canvas is unavailable in modern-ledger',
    );
  });

  it('keeps copy status empty initially and updates announcement on repeated identical copies', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    renderExplorer();

    const status = screen.getByTestId('color-explorer-copy-status');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.textContent).toBe('');

    const copyBtn = screen.getByRole('button', { name: 'Copy --sp-accent-primary' });
    fireEvent.click(copyBtn);

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(1);
      expect(status.textContent).toBe('Copied --sp-accent-primary to clipboard.');
    });

    fireEvent.click(copyBtn);

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(2);
      expect(status.textContent).toBe('Copied --sp-accent-primary to clipboard (2×).');
    });
  });

  it('announces accessible failure feedback and repeated-failure counts when clipboard fails', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('Permission denied'));
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    renderExplorer();

    const copyBtn = screen.getByRole('button', { name: 'Copy --sp-surface-canvas' });
    fireEvent.click(copyBtn);

    await waitFor(() => {
      const status = screen.getByTestId('color-explorer-copy-status');
      expect(status.textContent).toBe(
        'Could not copy --sp-surface-canvas. Clipboard access is unavailable.',
      );
      expect(status.textContent).not.toContain('Copied');
    });

    fireEvent.click(copyBtn);

    await waitFor(() => {
      const status = screen.getByTestId('color-explorer-copy-status');
      expect(status.textContent).toBe(
        'Could not copy --sp-surface-canvas. Clipboard access is unavailable (2×).',
      );
    });

    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: undefined,
    });

    fireEvent.click(screen.getByRole('button', { name: 'Copy --sp-text-primary' }));

    await waitFor(() => {
      const status = screen.getByTestId('color-explorer-copy-status');
      expect(status.textContent).toBe(
        'Could not copy --sp-text-primary. Clipboard access is unavailable.',
      );
    });
  });

  it('maintains localization parity across en, pt-BR, and es catalogs and UI interactions', async () => {
    const enKeys = Object.keys(enCatalog).sort();
    expect(Object.keys(ptBrCatalog).sort()).toEqual(enKeys);
    expect(Object.keys(esCatalog).sort()).toEqual(enKeys);

    mockComputedStylesFromPalettes();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'PT-BR Português' }));
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Explorador de Cores');
    expect(screen.getByTestId('color-explorer-shared-values').textContent).toContain(
      'Valores Computados Compartilhados (4)',
    );
    fireEvent.click(screen.getByRole('button', { name: 'surface.primary' }));
    expect(screen.getByTestId('color-explorer-relationship').textContent).toContain(
      'Relacionamento Semântico: surface.primary',
    );
    expect(screen.getByRole('button', { name: 'Limpar seleção' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Copiar --sp-accent-primary' }));
    await waitFor(() => {
      expect(screen.getByTestId('color-explorer-copy-status').textContent).toBe(
        '--sp-accent-primary copiado para a área de transferência.',
      );
    });

    fireEvent.click(screen.getByRole('button', { name: 'ES Español' }));
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Explorador de Colores');
    expect(screen.getByTestId('color-explorer-shared-values').textContent).toContain(
      'Valores Computados Compartidos (4)',
    );
    expect(screen.getByTestId('color-explorer-relationship').textContent).toContain(
      'Relación Semántica: surface.primary',
    );
    expect(screen.getByRole('button', { name: 'Limpiar selección' })).toBeInTheDocument();
  });
});
