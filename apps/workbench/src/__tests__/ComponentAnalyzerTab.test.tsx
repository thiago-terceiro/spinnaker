import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider, useI18n } from '../i18n/I18nContext.js';
import enLocale from '../i18n/locales/en.json' with { type: 'json' };
import esLocale from '../i18n/locales/es.json' with { type: 'json' };
import ptBRLocale from '../i18n/locales/pt-BR.json' with { type: 'json' };
import { ComponentAnalyzerTab } from '../tabs/ComponentAnalyzerTab.js';

function LocaleTestWrapper() {
  const { setLocale } = useI18n();
  return (
    <div>
      <button type="button" onClick={() => setLocale('pt-BR')}>
        Switch to PT-BR
      </button>
      <ComponentAnalyzerTab />
    </div>
  );
}

function renderAnalyzer() {
  return render(
    <I18nProvider>
      <LocaleTestWrapper />
    </I18nProvider>,
  );
}

function extractPlaceholders(value: string): string[] {
  return [...value.matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((m) => m[1] ?? '').sort();
}

describe('ComponentAnalyzerTab', () => {
  afterEach(() => {
    window.localStorage.clear();
    cleanup();
  });

  it('renders default sample diagnostics with safe vs review-required metadata and applies safe fixes without touching review-required edits', () => {
    renderAnalyzer();

    expect(screen.getByRole('heading', { name: 'Component Analyzer' })).toBeTruthy();
    expect(screen.getByText('5 Diagnostic(s)')).toBeTruthy();
    expect(screen.getByText('3 Safe autofix')).toBeTruthy();
    expect(screen.getByText('2 Review required')).toBeTruthy();

    expect(screen.getAllByText(/SettlementBanner\.tsx:3:/)).toHaveLength(3);
    expect(
      screen.getByText(/spinnaker\/no-raw-dom-primitives · SettlementBanner\.tsx:3:5/),
    ).toBeTruthy();
    expect(
      screen.getByText(/spinnaker\/no-hardcoded-style-values · SettlementBanner\.tsx:4:/),
    ).toBeTruthy();

    const applyButton = screen.getByRole('button', {
      name: 'Apply Safe Fixes',
    }) as HTMLButtonElement;
    expect(applyButton.disabled).toBe(false);
    fireEvent.click(applyButton);

    // Safe fixes resolved 3 violations on <div>; <span> and its ambiguous inline style remain together for review.
    expect(screen.getByText('2 Diagnostic(s)')).toBeTruthy();
    expect(screen.getByText('0 Safe autofix')).toBeTruthy();
    expect(screen.getByText('2 Review required')).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: 'Apply Safe Fixes' }) as HTMLButtonElement).disabled,
    ).toBe(true);

    const textarea = screen.getByRole('textbox', {
      name: /TSX component source \(SettlementBanner\.tsx\)/,
    }) as HTMLTextAreaElement;
    expect(textarea.value).toContain('<Box padding="space.400" backgroundColor="surface.primary">');
    expect(textarea.value).toContain('<span style={{ color: "#635bff", fontWeight: 700 }}>');

    // Reset restores the original unfixed sample and diagnostics.
    fireEvent.click(screen.getByRole('button', { name: 'Reset Component' }));
    expect(screen.getByText('5 Diagnostic(s)')).toBeTruthy();
    expect(textarea.value).toContain(
      '<div style={{ padding: "16px", backgroundColor: "#ffffff" }}>',
    );
  });

  it('switches across raw-primitives, financial-values, and compliant samples accurately', () => {
    renderAnalyzer();

    // 1. Raw HTML Primitives -> fully resolved by safe fixes
    fireEvent.click(
      screen.getByRole('button', { name: /Raw HTML Primitives CheckoutSummaryCard\.tsx/ }),
    );
    expect(screen.getByText('5 Safe autofix')).toBeTruthy();
    expect(screen.getByText('0 Review required')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Apply Safe Fixes' }));
    expect(screen.getByText('0 Violations · Verified')).toBeTruthy();

    // 2. Financial Formatting -> all review-required, never injects 'EUR' automatically
    fireEvent.click(screen.getByRole('button', { name: /Financial Formatting InvoiceRow\.tsx/ }));
    expect(screen.getByText('3 Diagnostic(s)')).toBeTruthy();
    expect(screen.getByText('0 Safe autofix')).toBeTruthy();
    expect(screen.getByText('3 Review required')).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: 'Apply Safe Fixes' }) as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(
      screen.getByText(
        'No safe automatic edits apply. Remaining diagnostics require manual review before modifying code.',
      ),
    ).toBeTruthy();

    // 3. Compliant Component -> verified clean
    fireEvent.click(
      screen.getByRole('button', { name: /Compliant Component VerifiedPayoutCard\.tsx/ }),
    );
    expect(screen.getByText('0 Violations · Verified')).toBeTruthy();
  });

  it('reports accurate multi-line syntax error location without executing pasted JSX', () => {
    const windowSpy = vi.fn();
    (globalThis as Record<string, unknown>).__UNSAFE_EXEC_PROBE__ = windowSpy;

    renderAnalyzer();

    const textarea = screen.getByRole('textbox', {
      name: /TSX component source/,
    }) as HTMLTextAreaElement;
    const brokenTsx = [
      'export function EditedPanel() {',
      '  globalThis.__UNSAFE_EXEC_PROBE__?.();',
      '  return (',
      '    <Box padding="space.200">',
      '      <Text>Unclosed tag',
      '  );',
      '}',
    ].join('\n');

    fireEvent.change(textarea, { target: { value: brokenTsx } });
    expect(screen.getByText('Source edited — run analysis to refresh')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Run Analysis' }));
    expect(windowSpy).not.toHaveBeenCalled();
    expect(screen.getByText('Syntax error')).toBeTruthy();
    expect(screen.getByText(/spinnaker\/syntax-error · SettlementBanner\.tsx:5:/)).toBeTruthy();

    delete (globalThis as Record<string, unknown>).__UNSAFE_EXEC_PROBE__;
  });

  it('maintains localization and key/placeholder parity across EN, PT-BR, and ES', () => {
    const enKeys = Object.keys(enLocale).sort();
    const ptKeys = Object.keys(ptBRLocale).sort();
    const esKeys = Object.keys(esLocale).sort();

    expect(ptKeys).toEqual(enKeys);
    expect(esKeys).toEqual(enKeys);

    for (const key of enKeys) {
      const k = key as keyof typeof enLocale;
      expect(extractPlaceholders(ptBRLocale[k])).toEqual(extractPlaceholders(enLocale[k]));
      expect(extractPlaceholders(esLocale[k])).toEqual(extractPlaceholders(enLocale[k]));
    }

    renderAnalyzer();
    fireEvent.click(screen.getByRole('button', { name: 'Switch to PT-BR' }));
    expect(screen.getByRole('heading', { name: 'Analisador de Componentes' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Executar Análise' })).toBeTruthy();
  });

  it('handles empty and whitespace-only input explicitly without reporting verified compliance', () => {
    renderAnalyzer();

    const textarea = screen.getByRole('textbox', {
      name: /TSX component source/,
    }) as HTMLTextAreaElement;

    for (const emptyValue of ['', '   \n\t  ']) {
      fireEvent.change(textarea, { target: { value: emptyValue } });
      expect(screen.getByText('Empty input')).toBeTruthy();
      expect(
        screen.getAllByText('Enter or paste TSX source code to run AST analysis.'),
      ).toHaveLength(2);
      expect(screen.queryByText('0 Violations · Verified')).toBeNull();
      expect(
        (screen.getByRole('button', { name: 'Run Analysis' }) as HTMLButtonElement).disabled,
      ).toBe(true);
      expect(
        (screen.getByRole('button', { name: 'Apply Safe Fixes' }) as HTMLButtonElement).disabled,
      ).toBe(true);
    }

    fireEvent.click(screen.getByRole('button', { name: 'Reset Component' }));
    expect(
      (screen.getByRole('button', { name: 'Run Analysis' }) as HTMLButtonElement).disabled,
    ).toBe(false);
    expect(screen.getByText('5 Diagnostic(s)')).toBeTruthy();
  });
});
