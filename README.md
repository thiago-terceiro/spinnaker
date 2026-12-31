# Spinnaker

[![CI](https://github.com/thiago-terceiro/spinnaker/actions/workflows/ci.yml/badge.svg)](https://github.com/thiago-terceiro/spinnaker/actions/workflows/ci.yml)

**Spinnaker** is a TypeScript monorepo combining an **Agent-Native Design System**, a **Model Context Protocol (MCP) Contract Server**, a **Hard-Steer AST Static Analysis Suite**, and an **Interactive 6-Tab Verification Workbench** for financial interfaces.

- **Target Live Demo (GitHub Pages):** `https://thiago-terceiro.github.io/spinnaker/` *(pending initial Pages activation in repository settings and post-merge live verification)*
- **CI Workflow:** [`.github/workflows/ci.yml`](.github/workflows/ci.yml) (`verify` -> `deploy` on pushes to `main`)

---

## Why Spinnaker Exists

Automated coding assistants often generate fragile UI code: raw `<div>` and `<span>` markup, hardcoded style literals, floating-point monetary arithmetic, and missing keyboard/focus semantics. Spinnaker encodes design-system standards as a machine-readable contract and deterministic verification pipeline:

- **Token-Driven Styling & Subtree Scoping:** Semantic tokens compile to static CSS custom properties with `<SpinnakerThemeProvider mode="subtree">` isolation across three themes (`modern-ledger`, `classic-compat`, `merchant-checkout`).
- **Deterministic AST Hard Steers:** `@spinnaker/eslint-plugin` flags raw DOM primitives, hardcoded style values, and bare financial numbers with safe, structured autofixes runnable both in ESLint and directly in the browser.
- **Contract-First MCP Interface:** `@spinnaker/mcp-server` exposes four Zod-validated tools over stdio (`spinnaker-mcp`) and via an in-browser JSON-RPC client for the Workbench.
- **Automated Accessibility & Localization:** WCAG 2.1/2.2 Level AAA assertions via Axe-Core in Playwright (`>= 44x44px` hit targets, `>= 7.0:1` contrast targets on tested pairs, keyboard operability) and full `en` / `pt-BR` / `es` catalogs (`132` keys each).

---

## Monorepo Architecture

```text
spinnaker/
├── packages/
│   ├── tokens/         # @spinnaker/tokens — Semantic tokens, contrast utils & subtree provider
│   ├── ui/             # @spinnaker/ui — Primitives, financial widgets, minor-unit types & Storybook
│   ├── eslint-plugin/  # @spinnaker/eslint-plugin — AST hard-steer rules & browser verifier
│   └── mcp-server/     # @spinnaker/mcp-server — MCP stdio contract server & browser JSON-RPC client
├── apps/
│   └── workbench/      # @spinnaker/workbench — 6-tab interactive verification studio (static Vite SPA)
└── skills/             # Progressive-disclosure UI skill router & reference specs
```

---

## Workbench Tabs (`@spinnaker/workbench`)

1. **Color Explorer** — Inspects all `24` semantic color tokens across `modern-ledger`, `classic-compat`, and `merchant-checkout` by reading live `getComputedStyle` CSS custom properties inside an isolated subtree, grouping duplicate computed colors, and mapping token relationships.
2. **Agent Steering Sandbox** — Side-by-side view of an unsteered snippet vs. contract-guided `@spinnaker/ui` financial widgets (`<MetricCard>`, `<FilterBar>`, `<TransactionTable>`, `<ActionModal>`), wired to live MCP contract lookups and AST verification.
3. **Subtree Theming & Blueprint Migrator** — Renders `classic-compat` and `merchant-checkout` subtrees side by side inside a `modern-ledger` shell alongside a step-by-step migration blueprint runner.
4. **Multi-Signal Comment Anchoring** — Pins review comments onto rendered widgets with 7 captured structural/semantic signals and resolves them deterministically (`Attached`, `Needs Review`, `Orphaned`) across sample rewrites, including an orphaned triage drawer.
5. **Live MCP & Progressive Skill Explorer** — Interactive progressive-disclosure skill loader, component contract viewer, and in-browser JSON-RPC 2.0 client calling all four MCP tools.
6. **Component Analyzer** — Live browser AST playground powered by `@spinnaker/eslint-plugin/browser` with four built-in sample components, diagnostic safety badges (`Safe autofix` vs. `Review required`), unified before/after line diffs, and one-click safe autofix application.

---

## Quickstart & Local Verification

Requires **Node.js `>= 22.0.0`** and **pnpm `12.21.0`** (declared in `package.json#packageManager`).

```bash
# Install workspace dependencies
pnpm install --frozen-lockfile

# Start the Workbench dev server (http://localhost:5173)
pnpm run dev

# Full verification suite (mirrors GitHub Actions CI)
pnpm run lint          # Biome lint & format check (LF line endings)
pnpm run typecheck     # Strict TypeScript check across all packages
pnpm run build         # Turborepo build (packages + static Workbench SPA)
pnpm run test          # Vitest unit tests (54 tests across 10 files)
pnpm run test:e2e      # Playwright + Axe-Core WCAG AAA E2E suite (3 tests)
```

To build and preview the Workbench under a GitHub Pages project subpath locally:

```bash
VITE_BASE_PATH=/spinnaker/ pnpm run build
pnpm --filter @spinnaker/workbench exec vite preview --host 127.0.0.1 --port 4173
# Open http://127.0.0.1:4173/spinnaker/
```

---

## Implementation Status & Honest Boundaries

### Implemented & CI-Verified
- All 4 workspace packages (`@spinnaker/tokens`, `@spinnaker/ui`, `@spinnaker/eslint-plugin`, `@spinnaker/mcp-server`) and the 6-tab static `@spinnaker/workbench` SPA.
- GitHub Actions `verify` job (`ubuntu-latest`, Node 22, `pnpm@12.21.0`): Biome lint (`90` files), strict `tsc`, Turborepo build, `54` Vitest unit tests, and `3` Playwright + Axe-Core WCAG AAA E2E tests (with finite CSS transition settling before Axe audits).
- Static GitHub Pages deployment job (`deploy`, gated on `needs: verify`, `push` to `main` only) using `VITE_BASE_PATH` from `actions/configure-pages@v5`, subpath asset checks, and official Pages actions (`configure-pages@v5`, `upload-pages-artifact@v5`, `deploy-pages@v4`).
- Full `en`, `pt-BR`, and `es` localization parity (`132` keys per locale) and zero-backend runtime (no remote API calls, no analytics/telemetry, and `spinnaker-mcp` stdio transport is excluded from browser bundles).

### Simulated / Static Demo Boundaries
- **Tab 3 (Blueprint Migrator):** The step-by-step migration animation is a deterministic `220ms` client-side simulation, not a live repository rewrite runner.
- **Tab 4 (Comment Anchoring):** Rewrite scenarios use fixed sample fixtures persisted locally in `localStorage` (`spinnaker-comments`, alongside locale preference `spinnaker-locale`).
- **Tab 5 (MCP Explorer):** Uses the in-browser `SpinnakerMcpBrowserClient` JSON-RPC simulator; the real `spinnaker-mcp` stdio binary is for local Node/agent integration and is never deployed as a remote network service.
- **Static Hosting Headers:** GitHub Pages cannot serve custom HTTP response headers such as strict CSP policies.

### Planned Backlog (`SPK-02`–`SPK-09`)
- `SPK-05` (*Urgent*): MCP boundary hardening and contract integrity (allowlisted component lookup, JSX/AST bounds, stdio integration tests).
- `SPK-02`: Single-source token architecture and deterministic CSS generation.
- `SPK-03`: `ActionModal` focus/lifecycle and `TransactionTable` keyboard navigation hardening.
- `SPK-04`: Shared browser-compatible AST analysis core across ESTree and Babel adapters.
- `SPK-06`: Real DOM comment anchoring replacing fixture-driven extraction.
- `SPK-07`: Deterministic offline evaluation and benchmark harness.
- `SPK-08`: Workbench dogfooding, real migration integrations, and bundle code-splitting.
- `SPK-09`: Runtime `localStorage` schema validation, `ErrorBoundary`, full localization audit, and CSP header strategy.
