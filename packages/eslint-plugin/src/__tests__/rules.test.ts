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

  it('returns structured syntax diagnostics without throwing on malformed JSX', () => {
    const broken = '<Box padding="space.200"><Text>unclosed';
    const result = verifyUiSnippet(broken);
    expect(result.passed).toBe(false);
    expect(result.diagnostics[0]?.ruleId).toBe('spinnaker/syntax-error');
  });
});
