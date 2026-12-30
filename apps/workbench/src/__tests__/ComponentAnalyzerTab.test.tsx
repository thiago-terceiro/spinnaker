import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider, useI18n } from '../i18n/I18nContext.js';
import enLocale from '../i18n/locales/en.json' with { type: 'json' };
import esLocale from '../i18n/locales/es.json' with { type: 'json' };
import ptBRLocale from '../i18n/locales/pt-BR.json' with { type: 'json' };

const { verifyUiSnippetSpy } = vi.hoisted(() => ({
  verifyUiSnippetSpy: vi.fn(),
}));

vi.mock('@spinnaker/eslint-plugin/browser', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@spinnaker/eslint-plugin/browser')>();
  verifyUiSnippetSpy.mockImplementation(actual.verifyUiSnippet);
  return {
    ...actual,
    verifyUiSnippet: verifyUiSnippetSpy,
  };
});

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
    verifyUiSnippetSpy.mockClear();
    window.localStorage.clear();
    cleanup();
  });

  it('defaults to CheckoutSummaryCard idle, preserves analysis results per component across switches, and isolates Reset', () => {
    renderAnalyzer();

    expect(screen.getByRole('heading', { name: 'Component Analyzer' })).toBeTruthy();
    const rawBtn = screen.getByRole('button', {
      name: /Raw HTML Primitives CheckoutSummaryCard\.tsx/,
    });
    const stylesBtn = screen.getByRole('button', {
      name: /Hardcoded Styles SettlementBanner\.tsx/,
    });

    // Initial selection is CheckoutSummaryCard in idle state without auto-running analysis.
    expect(rawBtn.getAttribute('aria-pressed')).toBe('true');
    expect(stylesBtn.getAttribute('aria-pressed')).toBe('false');
    expect(verifyUiSnippetSpy).toHaveBeenCalledTimes(0);
    expect(screen.getByText('Not analyzed')).toBeTruthy();
    expect(screen.getByText("Click Run Analysis to inspect this component's AST.")).toBeTruthy();
    expect(
      screen.getByText('Run analysis to preview safe automatic edits before applying changes.'),
    ).toBeTruthy();
    expect(screen.queryByText('5 Diagnostic(s)')).toBeNull();
    expect(screen.queryByText('0 Violations · Verified')).toBeNull();
    expect(
      (screen.getByRole('button', { name: 'Apply Safe Fixes' }) as HTMLButtonElement).disabled,
    ).toBe(true);

    // 1. Analyze CheckoutSummaryCard.
    fireEvent.click(screen.getByRole('button', { name: 'Run Analysis' }));
    expect(verifyUiSnippetSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByText('5 Safe autofix')).toBeTruthy();
    expect(screen.getByText('0 Review required')).toBeTruthy();

    // 2. Switch to SettlementBanner without triggering analysis automatically.
    fireEvent.click(stylesBtn);
    expect(verifyUiSnippetSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Not analyzed')).toBeTruthy();

    // 3. Analyze SettlementBanner and verify explicit inline-style diagnostic wording.
    fireEvent.click(screen.getByRole('button', { name: 'Run Analysis' }));
    expect(verifyUiSnippetSpy).toHaveBeenCalledTimes(2);
    expect(screen.getByText('5 Diagnostic(s)')).toBeTruthy();
    expect(screen.getByText('3 Safe autofix')).toBeTruthy();
    expect(screen.getByText('2 Review required')).toBeTruthy();
    expect(screen.getByText(/color #635bff has no exact semantic token match/)).toBeTruthy();
    expect(screen.getByText(/fontWeight: 700 has no supported Text prop/)).toBeTruthy();

    // 4. Switch back to CheckoutSummaryCard -> restores previous result without re-analyzing.
    fireEvent.click(rawBtn);
    expect(verifyUiSnippetSpy).toHaveBeenCalledTimes(2);
    expect(screen.getByText('5 Safe autofix')).toBeTruthy();
    expect(screen.getByText('0 Review required')).toBeTruthy();

    // 5. Reset CheckoutSummaryCard -> returns it to idle without re-running analysis.
    fireEvent.click(screen.getByRole('button', { name: 'Reset Component' }));
    expect(verifyUiSnippetSpy).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Not analyzed')).toBeTruthy();

    // 6. SettlementBanner's saved result remains intact; switching back keeps CheckoutSummaryCard idle.
    fireEvent.click(stylesBtn);
    expect(verifyUiSnippetSpy).toHaveBeenCalledTimes(2);
    expect(screen.getByText('5 Diagnostic(s)')).toBeTruthy();
    expect(screen.getByText('3 Safe autofix')).toBeTruthy();
    expect(screen.getByText('2 Review required')).toBeTruthy();

    fireEvent.click(rawBtn);
    expect(verifyUiSnippetSpy).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Not analyzed')).toBeTruthy();
  });

  it('applies safe fixes cleanly on SettlementBanner without dropping review-required styles', () => {
    renderAnalyzer();

    fireEvent.click(screen.getByRole('button', { name: /Hardcoded Styles SettlementBanner\.tsx/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Run Analysis' }));
    expect(verifyUiSnippetSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByText('5 Diagnostic(s)')).toBeTruthy();

    const applyButton = screen.getByRole('button', {
      name: 'Apply Safe Fixes',
    }) as HTMLButtonElement;
    expect(applyButton.disabled).toBe(false);
    fireEvent.click(applyButton);

    expect(verifyUiSnippetSpy).toHaveBeenCalledTimes(2);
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

    fireEvent.click(screen.getByRole('button', { name: 'Reset Component' }));
    expect(verifyUiSnippetSpy).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Not analyzed')).toBeTruthy();
    expect(textarea.value).toContain(
      '<div style={{ padding: "16px", backgroundColor: "#ffffff" }}>',
    );
  });

  it('switches across raw-primitives, financial-values, and compliant samples without auto-running analysis', () => {
    renderAnalyzer();

    // 1. Default Raw HTML Primitives -> idle until Run Analysis, then fully resolved by safe fixes
    expect(verifyUiSnippetSpy).toHaveBeenCalledTimes(0);
    expect(screen.getByText('Not analyzed')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Run Analysis' }));
    expect(verifyUiSnippetSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByText('5 Safe autofix')).toBeTruthy();
    expect(screen.getByText('0 Review required')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Apply Safe Fixes' }));
    expect(screen.getByText('0 Violations · Verified')).toBeTruthy();

    // 2. Financial Formatting -> idle until Run Analysis, then all review-required
    fireEvent.click(screen.getByRole('button', { name: /Financial Formatting InvoiceRow\.tsx/ }));
    expect(verifyUiSnippetSpy).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Not analyzed')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Run Analysis' }));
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

    // 3. Compliant Component -> idle until Run Analysis, then verified clean
    fireEvent.click(
      screen.getByRole('button', { name: /Compliant Component VerifiedPayoutCard\.tsx/ }),
    );
    expect(screen.getByText('Not analyzed')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Run Analysis' }));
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
    fireEvent.click(screen.getByRole('button', { name: 'Run Analysis' }));
    expect(windowSpy).not.toHaveBeenCalled();
    expect(screen.getByText('Syntax error')).toBeTruthy();
    expect(screen.getByText(/spinnaker\/syntax-error · CheckoutSummaryCard\.tsx:5:/)).toBeTruthy();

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
    expect(
      screen.getByRole('button', { name: /Primitivos HTML CheckoutSummaryCard\.tsx/ }),
    ).toBeTruthy();
    expect(ptBRLocale.analyzerSampleRawLabel).toBe('Primitivos HTML');
    expect(ptBRLocale.analyzerSampleRawLabel).not.toMatch(/crus/i);
    expect(ptBRLocale.analyzerSampleRawDesc).not.toMatch(/crus/i);
    expect(ptBRLocale.analyzerDiagnosticsEmpty).not.toMatch(/cruas/i);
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
    expect(screen.getByText('Not analyzed')).toBeTruthy();
    expect(verifyUiSnippetSpy).toHaveBeenCalledTimes(0);
  });
});
