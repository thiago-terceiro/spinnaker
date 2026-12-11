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

  it('reads resolved CSS custom properties via window.getComputedStyle across all three themes', () => {
    const computedByTheme: Record<string, Record<string, string>> = {
      'modern-ledger': {
        '--sp-accent-primary': ' #1e3a8a ',
        '--sp-surface-canvas': ' #f8fafc ',
      },
      'classic-compat': {
        '--sp-accent-primary': ' #1e3a5f ',
        '--sp-surface-canvas': ' #f5f3ee ',
      },
      'merchant-checkout': {
        '--sp-accent-primary': ' #064e3b ',
        '--sp-surface-canvas': ' #f4f7f6 ',
      },
    };

    const computedSpy = vi.spyOn(window, 'getComputedStyle').mockImplementation((element) => {
      const theme = element.getAttribute('data-spinnaker-theme') ?? 'modern-ledger';
      return {
        getPropertyValue: (prop: string) => computedByTheme[theme]?.[prop] ?? '',
      } as CSSStyleDeclaration;
    });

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
    expect(
      screen
        .getByTestId('token-value-accent.primary')
        .closest('td')
        ?.getAttribute('data-value-source'),
    ).toBe('computed');

    fireEvent.click(screen.getByRole('button', { name: 'merchant-checkout' }));
    expect(screen.getByTestId('token-value-accent.primary').textContent).toBe('#064e3b');
    expect(screen.getByTestId('token-value-surface.canvas').textContent).toBe('#f4f7f6');
    expect(
      screen
        .getByTestId('token-value-accent.primary')
        .closest('td')
        ?.getAttribute('data-value-source'),
    ).toBe('computed');
  });

  it('surfaces unavailable state visibly without substituting JS token hex values when CSS computation is empty', () => {
    vi.spyOn(window, 'getComputedStyle').mockImplementation(
      () =>
        ({
          getPropertyValue: (prop: string) => (prop === '--sp-accent-primary' ? '#1e3a8a' : ''),
        }) as CSSStyleDeclaration,
    );

    renderExplorer();

    expect(
      screen
        .getByTestId('token-value-accent.primary')
        .closest('td')
        ?.getAttribute('data-value-source'),
    ).toBe('computed');
    expect(screen.getByTestId('token-value-accent.primary').textContent).toBe('#1e3a8a');

    const canvasCell = screen.getByTestId('token-value-surface.canvas').closest('td');
    expect(canvasCell?.getAttribute('data-value-source')).toBe('unavailable');
    expect(screen.getByTestId('token-value-surface.canvas').textContent).toBe('Unavailable');
    expect(screen.getByTestId('token-value-surface.canvas').textContent).not.toContain('#f8fafc');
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

  it('announces accessible failure feedback when clipboard rejects or is unavailable', async () => {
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

    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: undefined,
    });

    fireEvent.click(screen.getByRole('button', { name: 'Copy --sp-text-primary' }));

    await waitFor(() => {
      const status = screen.getByTestId('color-explorer-copy-status');
      expect(status.textContent).toContain(
        'Could not copy --sp-text-primary. Clipboard access is unavailable.',
      );
    });
  });

  it('localizes UI labels and unavailable indicators in pt-BR and es while keeping technical identifiers untranslated', async () => {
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
    expect(screen.getByTestId('token-value-accent.primary').textContent).toBe('Indisponível');

    fireEvent.click(screen.getByRole('button', { name: 'Copiar --sp-accent-primary' }));
    await waitFor(() => {
      expect(screen.getByTestId('color-explorer-copy-status').textContent).toContain(
        '--sp-accent-primary copiado para a área de transferência.',
      );
    });

    fireEvent.click(screen.getByRole('button', { name: 'ES Español' }));
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Explorador de Colores');
    expect(screen.getByTestId('token-value-accent.primary').textContent).toBe('No disponible');
    expect(screen.getByTestId('color-explorer-copy-status').textContent).toContain(
      '--sp-accent-primary copiado al portapapeles.',
    );
  });
});
