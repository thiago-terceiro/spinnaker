import type { ESLint, Linter } from 'eslint';
import {
  type FixSafety,
  type HardSteerRuleId,
  type SnippetVerificationResult,
  type VerificationDiagnostic,
  type VerifyUiSnippetOptions,
  verifyUiSnippet,
} from './core/astVerifier.js';
import { noBareFinancialNumberRule } from './rules/no-bare-financial-number.js';
import { noHardcodedStyleValuesRule } from './rules/no-hardcoded-style-values.js';
import { noRawDomPrimitivesRule } from './rules/no-raw-dom-primitives.js';

export const spinnakerRules = {
  'no-raw-dom-primitives': noRawDomPrimitivesRule,
  'no-hardcoded-style-values': noHardcodedStyleValuesRule,
  'no-bare-financial-number': noBareFinancialNumberRule,
};

export const spinnakerPlugin: ESLint.Plugin = {
  meta: {
    name: '@spinnaker/eslint-plugin',
    version: '1.0.0',
  },
  rules: spinnakerRules,
};

export const recommendedConfig: Linter.Config = {
  plugins: {
    spinnaker: spinnakerPlugin,
  },
  rules: {
    'spinnaker/no-raw-dom-primitives': 'error' as const,
    'spinnaker/no-hardcoded-style-values': 'error' as const,
    'spinnaker/no-bare-financial-number': 'error' as const,
  },
};

export {
  type FixSafety,
  type HardSteerRuleId,
  type SnippetVerificationResult,
  type VerificationDiagnostic,
  type VerifyUiSnippetOptions,
  verifyUiSnippet,
};
export default spinnakerPlugin;
