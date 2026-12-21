import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, expect, it } from 'vitest';
import { spinnakerRules, verifyUiSnippet } from '../index.js';

const ruleTester = new RuleTester({
  languageOptions: {
    parser: tsParser,
    parserOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      ecmaFeatures: { jsx: true },
    },
  },
});

describe('@spinnaker/eslint-plugin ESLint RuleTester & AST verifier', () => {
  it('enforces spinnaker/no-raw-dom-primitives with deterministic autofix', () => {
    ruleTester.run('no-raw-dom-primitives', spinnakerRules['no-raw-dom-primitives'], {
      valid: [
        {
          code: '<Box padding="space.400"><Text as="span">EUR</Text><Button>Approve</Button></Box>',
        },
      ],
      invalid: [
        {
          code: '<div>EUR</div>',
          errors: [{ messageId: 'rawDom' }],
          output: '<Box>EUR</Box>',
        },
        {
          code: '<span>EUR</span>',
          errors: [{ messageId: 'rawDom' }],
          output: '<Text as="span">EUR</Text>',
        },
        {
          code: '<button>Approve</button>',
          errors: [{ messageId: 'rawDom' }],
          output: '<Button>Approve</Button>',
        },
      ],
    });
  });

  it('enforces spinnaker/no-hardcoded-style-values for inline styles and Tailwind utilities', () => {
    ruleTester.run('no-hardcoded-style-values', spinnakerRules['no-hardcoded-style-values'], {
      valid: [
        { code: '<Box padding="space.400" backgroundColor="surface.primary" keyline="default" />' },
      ],
      invalid: [
        {
          code: '<Box className="p-4 bg-white rounded-lg border" />',
          errors: [{ messageId: 'tailwindClass' }],
          output:
            '<Box padding="space.400" backgroundColor="surface.primary" radius="radius.lg" keyline="default" />',
        },
        {
          code: "<Text style={{ color: '#635bff' }}>Settled</Text>",
          errors: [{ messageId: 'hardcodedStyle' }],
          output: '<Text color="text.primary">Settled</Text>',
        },
      ],
    });
  });

  it('enforces spinnaker/no-bare-financial-number on monetary props and decimal literals', () => {
    ruleTester.run('no-bare-financial-number', spinnakerRules['no-bare-financial-number'], {
      valid: [
        {
          code: '<MetricCard label="Volume" value={currencyAmount(12999, "EUR")} delta={basisPoints(425)} />',
        },
      ],
      invalid: [
        {
          code: '<MetricCard label="Volume" value={129.99} delta={4.25} />',
          errors: [{ messageId: 'bareProp' }, { messageId: 'bareProp' }],
          output:
            '<MetricCard label="Volume" value={currencyAmount(12999, \'EUR\')} delta={basisPoints(425)} />',
        },
        {
          code: '<Text>129.99</Text>',
          errors: [{ messageId: 'bareText' }],
          output: "<Text>{formatCurrency(currencyAmount(12999, 'EUR'))}</Text>",
        },
      ],
    });
  });

  it('verifies and autofixes compound blurple slop snippets cleanly and idempotently in browser mode', () => {
    const slop = "<div style={{ color: '#635bff' }}>129.99</div>";
    const first = verifyUiSnippet(slop);

    expect(first.passed).toBe(false);
    expect(first.diagnostics.map((d) => d.ruleId)).toEqual(
      expect.arrayContaining([
        'spinnaker/no-hardcoded-style-values',
        'spinnaker/no-bare-financial-number',
        'spinnaker/no-raw-dom-primitives',
      ]),
    );
    expect(first.autofixedCode).toBe(
      '<Box padding="space.200"><Text color="text.primary">{formatCurrency(currencyAmount(12999, \'EUR\'))}</Text></Box>',
    );

    const second = verifyUiSnippet(first.autofixedCode);
    expect(second.passed).toBe(true);
    expect(second.diagnostics).toHaveLength(0);
  });

  it('returns structured syntax diagnostics with accurate multi-line location without throwing on malformed JSX', () => {
    const broken = [
      'export function BrokenCard() {',
      '  return (',
      '    <Box padding="space.200">',
      '      <Text>unclosed',
      '  );',
      '}',
    ].join('\n');
    const result = verifyUiSnippet(broken, { filePath: 'BrokenCard.tsx' });
    expect(result.passed).toBe(false);
    expect(result.filePath).toBe('BrokenCard.tsx');
    expect(result.safeFixCount).toBe(0);
    expect(result.reviewRequiredCount).toBe(1);
    expect(result.safeAutofixedCode).toBe(broken);
    expect(result.autofixedCode).toBe(broken);

    const diag = result.diagnostics[0];
    expect(diag?.ruleId).toBe('spinnaker/syntax-error');
    expect(diag?.filePath).toBe('BrokenCard.tsx');
    expect(diag?.fixable).toBe(false);
    expect(diag?.fixSafety).toBe('review-required');
    expect(diag?.line).toBe(4);
    expect(diag?.column).toBeGreaterThan(1);
  });

  it('separates safe autofixes from review-required fixes on compound snippets and currency literals', () => {
    const compound = "<div style={{ color: '#635bff' }}>129.99</div>";
    const result = verifyUiSnippet(compound, { filePath: 'SettlementRow.tsx' });

    expect(result.passed).toBe(false);
    expect(result.filePath).toBe('SettlementRow.tsx');
    expect(result.safeFixCount).toBe(1);
    expect(result.reviewRequiredCount).toBe(2);

    const rawDomDiag = result.diagnostics.find(
      (d) => d.ruleId === 'spinnaker/no-raw-dom-primitives',
    );
    const styleDiag = result.diagnostics.find(
      (d) => d.ruleId === 'spinnaker/no-hardcoded-style-values',
    );
    const financeDiag = result.diagnostics.find(
      (d) => d.ruleId === 'spinnaker/no-bare-financial-number',
    );

    expect(rawDomDiag?.id).toContain('spinnaker/no-raw-dom-primitives:');
    expect(rawDomDiag?.fixable).toBe(true);
    expect(rawDomDiag?.fixSafety).toBe('safe');
    expect(styleDiag?.fixSafety).toBe('review-required');
    expect(financeDiag?.fixSafety).toBe('review-required');

    // Safe autofix rewrites the raw <div> without dropping ambiguous inline style or assuming 'EUR'.
    expect(result.safeAutofixedCode).toBe("<Box style={{ color: '#635bff' }}>129.99</Box>");
    expect(result.safeAutofixedCode).not.toContain('EUR');
    // Legacy autofixedCode remains backward-compatible.
    expect(result.autofixedCode).toBe(
      '<Box padding="space.200"><Text color="text.primary">{formatCurrency(currencyAmount(12999, \'EUR\'))}</Text></Box>',
    );
  });

  it('treats currency-less financial props and decimals as review-required without modifying source in safeAutofixedCode', () => {
    const snippet = [
      'export function InvoiceRow() {',
      '  return (',
      '    <Box padding="space.300">',
      '      <MetricCard label="Invoice" value={129.99} delta={-1.25} />',
      '      <Text>429.00</Text>',
      '    </Box>',
      '  );',
      '}',
    ].join('\n');

    const result = verifyUiSnippet(snippet, { filePath: 'InvoiceRow.tsx' });
    expect(result.passed).toBe(false);
    expect(result.diagnostics).toHaveLength(3);
    expect(result.safeFixCount).toBe(0);
    expect(result.reviewRequiredCount).toBe(3);
    expect(result.diagnostics.every((d) => d.fixSafety === 'review-required')).toBe(true);
    expect(result.safeAutofixedCode).toBe(snippet);
  });

  it('applies safe fixes cleanly on multi-line TSX with raw DOM primitives and exact Tailwind tokens while preserving indentation', () => {
    const snippet = [
      'export function CheckoutSummaryCard() {',
      '  return (',
      '    <div className="p-4 bg-white rounded-lg border">',
      "      <span style={{ color: '#0f172a' }}>Ready to settle</span>",
      '      <button type="button">Approve</button>',
      '    </div>',
      '  );',
      '}',
    ].join('\n');

    const first = verifyUiSnippet(snippet, { filePath: 'CheckoutSummaryCard.tsx' });
    expect(first.passed).toBe(false);
    expect(first.reviewRequiredCount).toBe(0);
    expect(first.safeFixCount).toBe(5);
    expect(first.safeAutofixedCode).toBe(
      [
        'export function CheckoutSummaryCard() {',
        '  return (',
        '    <Box padding="space.400" backgroundColor="surface.primary" radius="radius.lg" keyline="default">',
        '      <Text as="span" color="text.primary">Ready to settle</Text>',
        '      <Button type="button">Approve</Button>',
        '    </Box>',
        '  );',
        '}',
      ].join('\n'),
    );

    const second = verifyUiSnippet(first.safeAutofixedCode, {
      filePath: 'CheckoutSummaryCard.tsx',
    });
    expect(second.passed).toBe(true);
    expect(second.diagnostics).toHaveLength(0);
  });

  it('preserves unrelated operators, strings, comments, and TypeScript expressions byte-for-byte during safe autofixes', () => {
    const snippet = [
      'export function GuardedSummary({ count, a, b }: { count: number; a: number; b: number }) {',
      '  // keep   multiple   spaces in line comment',
      '  /* keep   aligned   spaces in block comment */',
      '  const isPositive = count > 0;',
      '  const meetsMin = a >= b;',
      '  const statusLabel = isPositive && meetsMin ? "Ready  now" : "Hold  batch";',
      '  return (',
      '    <div className="p-4 bg-white">',
      "      <span style={{ color: '#0f172a' }}>{statusLabel}</span>",
      '    </div>',
      '  );',
      '}',
    ].join('\n');

    const result = verifyUiSnippet(snippet, { filePath: 'GuardedSummary.tsx' });
    expect(result.reviewRequiredCount).toBe(0);
    expect(result.safeAutofixedCode).toBe(
      [
        'export function GuardedSummary({ count, a, b }: { count: number; a: number; b: number }) {',
        '  // keep   multiple   spaces in line comment',
        '  /* keep   aligned   spaces in block comment */',
        '  const isPositive = count > 0;',
        '  const meetsMin = a >= b;',
        '  const statusLabel = isPositive && meetsMin ? "Ready  now" : "Hold  batch";',
        '  return (',
        '    <Box padding="space.400" backgroundColor="surface.primary">',
        '      <Text as="span" color="text.primary">{statusLabel}</Text>',
        '    </Box>',
        '  );',
        '}',
      ].join('\n'),
    );
  });

  it('validates emitted props against the resolved @spinnaker/ui primitive before marking edits safe', () => {
    // 1. <button className="p-4 bg-white"> -> Button (no layout token props supported)
    const buttonRes = verifyUiSnippet('<button className="p-4 bg-white">Approve</button>');
    expect(
      buttonRes.diagnostics.find((d) => d.ruleId === 'spinnaker/no-raw-dom-primitives'),
    ).toMatchObject({
      fixSafety: 'safe',
      suggestion: expect.stringContaining('<Button>'),
    });
    expect(
      buttonRes.diagnostics.find((d) => d.ruleId === 'spinnaker/no-hardcoded-style-values'),
    ).toMatchObject({
      fixSafety: 'review-required',
      suggestion: expect.stringContaining('<Button> does not support padding, backgroundColor'),
    });
    expect(buttonRes.safeAutofixedCode).toBe('<Button className="p-4 bg-white">Approve</Button>');

    // 2. <span className="p-4"> -> Text (no padding prop supported)
    const spanPadRes = verifyUiSnippet('<span className="p-4">Note</span>');
    expect(
      spanPadRes.diagnostics.find((d) => d.ruleId === 'spinnaker/no-raw-dom-primitives'),
    ).toMatchObject({
      fixSafety: 'safe',
      suggestion: expect.stringContaining('<Text>'),
    });
    expect(
      spanPadRes.diagnostics.find((d) => d.ruleId === 'spinnaker/no-hardcoded-style-values'),
    ).toMatchObject({
      fixSafety: 'review-required',
      suggestion: expect.stringContaining('<Text> does not support padding'),
    });
    expect(spanPadRes.safeAutofixedCode).toBe('<Text as="span" className="p-4">Note</Text>');

    // 3. <div style={{ gap: '16px' }}> -> Box (no gap prop supported)
    const divGapRes = verifyUiSnippet("<div style={{ gap: '16px' }}>Items</div>");
    expect(
      divGapRes.diagnostics.find((d) => d.ruleId === 'spinnaker/no-raw-dom-primitives'),
    ).toMatchObject({
      fixSafety: 'safe',
      suggestion: expect.stringContaining('<Box>'),
    });
    expect(
      divGapRes.diagnostics.find((d) => d.ruleId === 'spinnaker/no-hardcoded-style-values'),
    ).toMatchObject({
      fixSafety: 'review-required',
      suggestion: expect.stringContaining('<Box> does not support gap'),
    });
    expect(divGapRes.safeAutofixedCode).toBe("<Box style={{ gap: '16px' }}>Items</Box>");

    // 4. <span className="flex" style={{ color: '#0f172a' }}> -> Inline (must NOT silently drop color)
    const spanFlexColorRes = verifyUiSnippet(
      '<span className="flex" style={{ color: \'#0f172a\' }}>Label</span>',
    );
    expect(
      spanFlexColorRes.diagnostics.find((d) => d.ruleId === 'spinnaker/no-raw-dom-primitives'),
    ).toMatchObject({
      fixSafety: 'safe',
      suggestion: expect.stringContaining('<Inline>'),
    });
    const styleDiags = spanFlexColorRes.diagnostics.filter(
      (d) => d.ruleId === 'spinnaker/no-hardcoded-style-values',
    );
    expect(styleDiags).toHaveLength(2);
    expect(styleDiags.every((d) => d.fixSafety === 'review-required')).toBe(true);
    expect(styleDiags.some((d) => d.suggestion.includes('<Inline> does not support color'))).toBe(
      true,
    );
    expect(spanFlexColorRes.safeAutofixedCode).toBe(
      '<Inline className="flex" style={{ color: \'#0f172a\' }}>Label</Inline>',
    );

    // Positive controls: genuinely safe primitive/prop combinations remain safe.
    const stackRes = verifyUiSnippet(
      '<div className="flex flex-col gap-3 p-4 bg-white rounded-lg border">Card</div>',
    );
    expect(stackRes.reviewRequiredCount).toBe(0);
    expect(stackRes.safeAutofixedCode).toBe(
      '<Stack padding="space.400" gap="space.300" backgroundColor="surface.primary" radius="radius.lg" keyline="default">Card</Stack>',
    );

    const stackInlineStyleRes = verifyUiSnippet(
      "<Stack style={{ gap: '16px', padding: '12px' }}>Body</Stack>",
    );
    expect(stackInlineStyleRes.reviewRequiredCount).toBe(0);
    expect(stackInlineStyleRes.safeAutofixedCode).toBe(
      '<Stack gap="space.400" padding="space.300">Body</Stack>',
    );

    const inlineGapRes = verifyUiSnippet("<Inline style={{ gap: '8px' }}>Row</Inline>");
    expect(inlineGapRes.reviewRequiredCount).toBe(0);
    expect(inlineGapRes.safeAutofixedCode).toBe('<Inline gap="space.200">Row</Inline>');

    const spanColorRes = verifyUiSnippet("<span style={{ color: '#0f172a' }}>Text</span>");
    expect(spanColorRes.reviewRequiredCount).toBe(0);
    expect(spanColorRes.safeAutofixedCode).toBe('<Text as="span" color="text.primary">Text</Text>');
  });
});
