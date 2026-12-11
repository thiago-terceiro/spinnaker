import { COLOR_CSS_VAR_MAP, SPINNAKER_THEMES } from '@spinnaker/tokens';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App.js';
import { I18nProvider } from '../i18n/I18nContext.js';
import { ColorExplorerTab } from '../tabs/ColorExplorerTab.js';

function renderExplorer() {
  return render(
    <I18nProvider>
      <ColorExplorerTab />
    </I18nProvider>,
  );
}

describe('ColorExplorerTab', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('renders all three themes and updates data-spinnaker-theme on selection', () => {
    renderExplorer();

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

  it('reads resolved CSS custom properties via window.getComputedStyle and falls back when empty', () => {
    const computedSpy = vi.spyOn(window, 'getComputedStyle').mockImplementation((element) => {
      const theme = element.getAttribute('data-spinnaker-theme');
      return {
        getPropertyValue: (prop: string) => {
          if (prop === '--sp-accent-primary') {
            if (theme === 'classic-compat') return ' #1e3a5f ';
            if (theme === 'merchant-checkout') return ' #064e3b ';
            return ' #1e3a8a ';
          }
          return '';
        },
      } as CSSStyleDeclaration;
    });

    renderExplorer();

    expect(computedSpy).toHaveBeenCalled();
    expect(screen.getByTestId('token-value-accent.primary').textContent).toBe('#1e3a8a');
    expect(
      screen
        .getByTestId('token-value-accent.primary')
        .closest('td')
        ?.getAttribute('data-value-source'),
    ).toBe('computed');
    // Unmocked variables in jsdom cleanly fall back to exported palette value
    expect(
      screen
        .getByTestId('token-value-surface.canvas')
        .closest('td')
        ?.getAttribute('data-value-source'),
    ).toBe('fallback');
    expect(screen.getByTestId('token-value-surface.canvas').textContent).toBe('#f8fafc');

    fireEvent.click(screen.getByRole('button', { name: 'classic-compat' }));
    expect(screen.getByTestId('token-value-accent.primary').textContent).toBe('#1e3a5f');
  });

  it('copies CSS variable name via clipboard API and announces accessible success feedback', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    renderExplorer();

    fireEvent.click(screen.getByRole('button', { name: 'Copy --sp-accent-primary' }));

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('--sp-accent-primary');
      const status = screen.getByTestId('color-explorer-copy-status');
      expect(status.getAttribute('aria-live')).toBe('polite');
      expect(status.textContent).toContain('Copied --sp-accent-primary to clipboard.');
    });
  });

  it('announces accessible failure feedback and does not report success when clipboard fails', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('Permission denied'));
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    renderExplorer();

    fireEvent.click(screen.getByRole('button', { name: 'Copy --sp-surface-canvas' }));

    await waitFor(() => {
      const status = screen.getByTestId('color-explorer-copy-status');
      expect(status.textContent).toContain(
        'Could not copy --sp-surface-canvas. Clipboard access is unavailable.',
      );
      expect(status.textContent).not.toContain('Copied');
    });
  });

  it('localizes UI labels in pt-BR and es while keeping technical identifiers untranslated', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'PT-BR Português' }));
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Explorador de Cores');
    expect(screen.getByRole('button', { name: 'classic-compat' })).toBeInTheDocument();
    expect(screen.getByTestId('token-row-accent.primary').textContent).toContain('accent.primary');
    expect(screen.getByTestId('token-row-accent.primary').textContent).toContain(
      '--sp-accent-primary',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Copiar --sp-accent-primary' }));
    await waitFor(() => {
      expect(screen.getByTestId('color-explorer-copy-status').textContent).toContain(
        '--sp-accent-primary copiado para a área de transferência.',
      );
    });

    fireEvent.click(screen.getByRole('button', { name: 'ES Español' }));
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Explorador de Colores');
  });
});
