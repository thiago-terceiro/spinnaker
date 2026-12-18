export {
  type FixSafety,
  type HardSteerRuleId,
  type SnippetVerificationResult,
  type VerificationDiagnostic,
  type VerifyUiSnippetOptions,
  verifyUiSnippet,
} from './core/astVerifier.js';
export {
  isTailwindUtilityClass,
  mapTailwindClassList,
  suggestColorTokenForCss,
  suggestSpacingTokenForCss,
} from './core/tokenSuggestions.js';

export const SPINNAKER_RULE_DESCRIPTIONS = {
  'spinnaker/no-raw-dom-primitives':
    'Blocks raw <div>, <span>, and <button> elements and autofixes to <Box>, <Inline>/<Text>, or <Button>.',
  'spinnaker/no-hardcoded-style-values':
    'Blocks hex colors, pixel literals, and Tailwind utilities, suggesting nearest @spinnaker/tokens.',
  'spinnaker/no-bare-financial-number':
    'Requires branded CurrencyAmount or BasisPoints objects rather than bare JS numbers.',
} as const;
