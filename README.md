# Spinnaker

> **Status:** Actively in Development — building ticket by ticket.

**Spinnaker** is a monorepo engineering platform combining an **Agent-Native Design System**, a **Model Context Protocol (MCP) Contract Server**, a **Hard-Steer AST Static Analysis Suite**, and an **Interactive Verification Workbench** for high-craft financial interfaces.

---

## Why Spinnaker Exists

Automated coding assistants frequently produce fragile UI code: raw `<div>` and `<span>` soup, arbitrary inline styles and utility classes, unbranded floating-point arithmetic on monetary values, and missing WAI-ARIA keyboard/focus semantics.

Spinnaker addresses this by treating a Design System not merely as a component library, but as a **machine-readable contract and deterministic verification harness**:

- **Zero-Runtime-Overhead Tokens:** Semantic design tokens compile to static CSS custom properties with strict Content Security Policy (CSP) safety and local subtree scoping.
- **Progressive Disclosure Context:** Lightweight skill routing loads only the component and accessibility contracts relevant to the active task, reducing prompt token footprint compared to monolithic instructions.
- **Deterministic AST Hard Steers:** Compiler-grade lint rules with automatic AST fixes reject raw DOM primitives, hardcoded style literals, and bare financial floats before code reaches review.
- **Contract-First Tooling:** An MCP server exposes compact manifests, TypeScript prop schemas, accessibility invariants, and live snippet verification over structured JSON-RPC.

---

## Planned Monorepo Architecture

```text
spinnaker/
├── packages/
│   ├── tokens/         # @spinnaker/tokens — Semantic token engine & subtree theming
│   ├── ui/             # @spinnaker/ui — Composable React + TypeScript primitives & financial widgets
│   ├── eslint-plugin/  # @spinnaker/eslint-plugin — Hard-steer AST rules & deterministic autofixes
│   └── mcp-server/     # @spinnaker/mcp-server — MCP contract server & in-browser simulator
├── apps/
│   └── workbench/      # @spinnaker/workbench — Interactive 5-module verification studio
└── skills/             # Progressive-disclosure skill router & reference specifications
```

### 1. `@spinnaker/tokens` — Semantic Design Token Engine & Subtree Theming
- Semantic scales for color, spacing, typography, elevation, keylines, radii, and responsive fractional widths.
- **WCAG 2.2 Level AAA Contrast:** Every semantic text/surface pair across all themes targets `>= 7.0:1` normal text contrast.
- **Local Subtree Theming:** `<SpinnakerThemeProvider mode="subtree" theme="modern-ledger | classic-compat | merchant-checkout">` scopes resolved CSS custom properties via `data-spinnaker-theme` attributes without global CSS leakage or runtime `<style>` injection.

### 2. `@spinnaker/ui` — Strict Financial Primitives & Components
- **Zero-HTML-Leakage Layout Primitives:** `<Box>`, `<Stack>`, `<Inline>`, `<Text>`, `<Button>`, and `<Badge>` accept strictly typed token props (`padding`, `gap`, `backgroundColor`, `keyline`, `alignY`, fractional `width`) so product views avoid raw `<div>`, `<span>`, or `<button>` elements.
- **Type-Safe Financial Arithmetic:** Branded minor-unit integer types (`CurrencyAmount` and `BasisPoints`) prevent IEEE-754 floating-point drift on monetary amounts and basis-point deltas.
- **High-Craft Financial Components:**
  - `<MetricCard>` — KPI display with tabular numerals (`tabular-nums`), delta badges, and accessible inline SVG sparklines.
  - `<TransactionTable>` — Keyboard-navigable ledger grid with deterministic empty states, loading skeletons, status badges (`succeeded`, `disputed`, `refunded`, `flagged`), and disambiguated row actions.
  - `<ActionModal>` & `<FilterBar>` — Full WAI-ARIA dialog focus trapping, `Escape` dismissal, focus restoration, and `aria-pressed` filter groups.

### 3. `@spinnaker/eslint-plugin` — Hard-Steer Static Analysis Suite
Blocking lint diagnostics paired with deterministic AST `--fix` transforms:
- `spinnaker/no-raw-dom-primitives`: Flags raw `<div>`, `<span>`, and `<button>` in product views and rewrites them to `<Box>`, `<Inline>`/`<Text>`, or `<Button>`.
- `spinnaker/no-hardcoded-style-values`: Blocks arbitrary hex colors, pixel literals, and unvalidated utility class strings, suggesting the nearest semantic token from `@spinnaker/tokens`.
- `spinnaker/no-bare-financial-number`: Enforces typed `CurrencyAmount` and `BasisPoints` constructors over bare JavaScript `number` literals in financial props and currency displays.

### 4. `@spinnaker/mcp-server` — Model Context Protocol Contract Server
Exposes four focused, Zod-validated tools (over stdio and via an in-browser JSON-RPC simulator):
- `spinnaker_list_components` — Compact manifest of available components and usage guidance.
- `spinnaker_get_component_contract` — Exact TypeScript prop schema, WAI-ARIA invariants, and canonical Markdoc code examples + AST.
- `spinnaker_resolve_theme_tokens` — Resolves semantic token aliases across `modern-ledger`, `classic-compat`, and `merchant-checkout`.
- `spinnaker_verify_ui_snippet` — Executes the AST hard-steer verifier against JSX snippets and returns structured errors plus autofixed code.

### 5. `@spinnaker/workbench` — Interactive Verification Studio
A five-tab engineering studio built to test and demonstrate the full workflow:
1. **Agent Steering Sandbox:** Side-by-side comparison of unsteered UI output vs. the progressive-skill + MCP + AST hard-steer pipeline.
2. **Subtree Theming & Blueprint Migrator:** Simultaneous multi-theme rendering (`modern-ledger`, `classic-compat`, `merchant-checkout`) and a step-by-step code-driven migration runner.
3. **Multi-Signal Comment Anchoring Engine:** Captures 7 structural, semantic, and text signals (`semanticLabel`, `stableId`, `textEvidence`, `domPath`, `listKey`, `surroundingState`, `isUniqueAtCreation`) so pinned design review comments re-resolve deterministically as `Attached`, `Needs Review`, or `Orphaned` across JSX rewrites.
4. **Live MCP & Progressive Skill Explorer:** Inspects modular skill token footprints, Markdoc AST payloads, and live JSON-RPC 2.0 MCP tool calls.
5. **Evaluation Benchmarks & AST Linter Sandbox:** Tracks pass rates, token cost, and accessibility scores across 12 UI tasks alongside a live JSX AST linter and autofix playground.

---

## Engineering Standards

- **Type Safety:** Strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`) across every package and application.
- **Accessibility:** WCAG 2.1 / 2.2 Level AAA targets (`44x44px` minimum interactive hit targets, `>= 7.0:1` normal text contrast, Label in Name compliance, full keyboard navigation, and automated Axe-Core verification).
- **Internationalization:** Full localization parity across English (`en`), Brazilian Portuguese (`pt-BR`), and Spanish (`es`) using `Intl` formatting.
- **Verification:** Isolated Storybook stories with accessibility checks, Vitest unit suites, ESLint `RuleTester` specs, and Playwright end-to-end tests across desktop and mobile viewports.

---

## Roadmap & Upcoming Tickets

- [ ] Ticket 1: Monorepo workspace scaffolding, TypeScript & lint baseline, and progressive skill specs
- [ ] Ticket 2: `@spinnaker/tokens` semantic palette, contrast verification, and CSP-safe subtree theming
- [ ] Ticket 3: `@spinnaker/ui` primitives, integer financial types, financial components, and Storybook suite
- [ ] Ticket 4: `@spinnaker/eslint-plugin` AST hard-steer rules, autofix engine, and `RuleTester` coverage
- [ ] Ticket 5: `@spinnaker/mcp-server` Zod-validated MCP tools and browser JSON-RPC client
- [ ] Ticket 6: `@spinnaker/workbench` 5-tab verification studio, i18n catalogs, and Playwright + Axe-Core AAA E2E gate
