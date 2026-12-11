# Subtree Theming Reference (`@spinnaker/tokens`)

Spinnaker supports zero-runtime-overhead, CSP-safe **Local Subtree Theming** so platform teams can modernize legacy views incrementally without a big-bang rewrite.

## Themes
1. **`modern-ledger`**: Crisp slate/white surfaces with deep navy `#1e3a8a` accent (>=7.0:1 AAA). Default shell theme.
2. **`classic-compat`**: Warm parchment/ink palette (`#f5f3ee` / `#1c1917`) for embedded legacy dispute & settlement widgets.
3. **`merchant-checkout`**: Emerald trust surface (`#f4f7f6` / `#064e3b`) for live merchant checkout previews.

## Usage
```tsx
import { SpinnakerThemeProvider } from '@spinnaker/tokens/react';
import '@spinnaker/tokens/styles.css';

<SpinnakerThemeProvider mode="subtree" theme="classic-compat">
  <LegacyDisputePanel />
</SpinnakerThemeProvider>
```

## CSP & Isolation Guarantees
- Sets `data-spinnaker-theme="<theme>"` on a scoped wrapper element.
- Resolves all `--sp-*` CSS custom properties exclusively from static precompiled CSS (`@spinnaker/tokens/styles.css`).
- **Never** injects runtime `<style>` tags (`style-src 'self'` CSP safe).
- Nested `<SpinnakerThemeProvider mode="subtree">` scopes override parent tokens locally without leaking upward or to sibling subtrees.
