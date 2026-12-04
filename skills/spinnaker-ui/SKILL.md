---
name: spinnaker-ui
description: Progressive-disclosure router for Spinnaker financial UI architecture, layout primitives, CSP-safe subtree theming, currency formatting, and WCAG AAA accessibility contracts.
---

# Spinnaker UI Engineering Skill

Load **only** the reference document(s) needed for your current task, and verify via `@spinnaker/mcp-server` before finalizing JSX.

## Routing Table
| Task Intent | Load Reference | MCP Tool |
|---|---|---|
| Page layout, spacing, keylines, cards, stacks, buttons | [references/layout-primitives.md](./references/layout-primitives.md) | `spinnaker_get_component_contract` |
| Embedding legacy/checkout widgets or theme scoping | [references/subtree-theming.md](./references/subtree-theming.md) | `spinnaker_resolve_theme_tokens` |
| KPIs, currency/bps formatting, tables, modals, filters, a11y | [references/data-display-and-a11y.md](./references/data-display-and-a11y.md) | `spinnaker_get_component_contract` |
| Verifying generated JSX against hard-steer AST rules | — | `spinnaker_verify_ui_snippet` |

## Non-Negotiable Invariants
1. **Zero Raw DOM**: Never write `<div>`, `<span>`, or `<button>` in view files; use `<Box>`, `<Stack>`, `<Inline>`, `<Text>`, `<Button>`.
2. **Zero Hardcoded Styles**: Never write hex colors (`#635bff`), `px` strings, or Tailwind classes (`p-4`, `bg-white`). Use semantic tokens from `@spinnaker/tokens`.
3. **Zero Bare Financial Numbers**: Wrap monetary amounts with `currencyAmount(minorUnits, 'EUR' | 'GBP' | 'USD' | 'CHF')` and rates/deltas with `basisPoints(bps)`.
4. **WCAG 2.2 Level AAA**: Every interactive target >= 44x44px, text contrast >= 7.0:1, Label in Name preserved.
