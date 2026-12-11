export type ComponentCategory = 'layout' | 'financial' | 'overlay' | 'theming';

export interface MarkdocAstNode {
  type: 'document' | 'heading' | 'paragraph' | 'tag' | 'fence' | 'list' | 'item';
  tag?: string;
  attributes?: Record<string, string | boolean>;
  content?: string;
  children?: MarkdocAstNode[];
}

export interface ComponentPropSpec {
  name: string;
  type: string;
  required: boolean;
  defaultValue?: string;
  description: string;
}

export interface SpinnakerComponentContract {
  name: string;
  category: ComponentCategory;
  summary: string;
  whenToUse: string;
  props: ComponentPropSpec[];
  accessibilityInvariants: string[];
  markdocSource: string;
  markdocAst: MarkdocAstNode;
  canonicalTsx: string;
}

export function estimateTokenCount(payload: unknown): number {
  const serialized = typeof payload === 'string' ? payload : JSON.stringify(payload);
  return Math.max(1, Math.ceil(serialized.length / 4));
}

export const COMPONENT_CONTRACTS: Record<string, SpinnakerComponentContract> = {
  Box: {
    name: 'Box',
    category: 'layout',
    summary: 'Zero-HTML-leakage structural container mapped strictly to @spinnaker/tokens.',
    whenToUse:
      'Use instead of <div>, <section>, or <article> for surfaces, padding, keylines, and fractional widths.',
    props: [
      {
        name: 'as',
        type: "'div' | 'section' | 'article' | 'aside' | 'header' | 'main' | 'footer'",
        required: false,
        defaultValue: "'div'",
        description: 'Semantic HTML landmark element.',
      },
      {
        name: 'padding',
        type: 'SpacingToken',
        required: false,
        description: 'Uniform padding token (e.g. space.400).',
      },
      {
        name: 'backgroundColor',
        type: 'SurfaceToken',
        required: false,
        description: 'Semantic surface background token.',
      },
      {
        name: 'keyline',
        type: "'none' | 'default' | 'strong' | 'accent' | 'danger'",
        required: false,
        description: 'Crisp 1px token-resolved border.',
      },
      { name: 'radius', type: 'RadiusToken', required: false, description: 'Border radius token.' },
      {
        name: 'width',
        type: "'auto' | 'full' | '1/2' | '1/3' | '2/3' | '1/4' | '3/4'",
        required: false,
        description: 'Responsive mobile-first width fraction.',
      },
    ],
    accessibilityInvariants: [
      'Never attach click handlers directly to Box; use Button for interactive actions.',
      'Use semantic `as` landmarks (`section`, `article`, `main`) for screen-reader navigation.',
    ],
    markdocSource: `{% callout type="contract" component="Box" %}\nReplace raw <div> containers with <Box> using semantic surface and spacing tokens.\n{% /callout %}\n\n\`\`\`tsx\n<Box as="section" padding="space.400" backgroundColor="surface.primary" keyline="default" radius="radius.md">\n  <Text variant="heading">SEPA Settlement Batch</Text>\n</Box>\n\`\`\``,
    markdocAst: {
      type: 'document',
      children: [
        {
          type: 'tag',
          tag: 'callout',
          attributes: { type: 'contract', component: 'Box' },
          children: [
            {
              type: 'paragraph',
              content:
                'Replace raw <div> containers with <Box> using semantic surface and spacing tokens.',
            },
          ],
        },
        {
          type: 'fence',
          attributes: { language: 'tsx' },
          content:
            '<Box as="section" padding="space.400" backgroundColor="surface.primary" keyline="default" radius="radius.md">\n  <Text variant="heading">SEPA Settlement Batch</Text>\n</Box>',
        },
      ],
    },
    canonicalTsx: `<Box as="section" padding="space.400" backgroundColor="surface.primary" keyline="default" radius="radius.md">\n  <Text variant="heading">SEPA Settlement Batch</Text>\n</Box>`,
  },
  Stack: {
    name: 'Stack',
    category: 'layout',
    summary: 'Vertical flex rhythm container enforcing tokenized gaps.',
    whenToUse: 'Use for vertical page sections, card bodies, and form fields.',
    props: [
      {
        name: 'gap',
        type: 'SpacingToken',
        required: false,
        defaultValue: "'space.300'",
        description: 'Vertical spacing token between children.',
      },
      {
        name: 'alignX',
        type: "'start' | 'center' | 'end' | 'stretch'",
        required: false,
        defaultValue: "'stretch'",
        description: 'Horizontal cross-axis alignment.',
      },
      {
        name: 'padding',
        type: 'SpacingToken',
        required: false,
        description: 'Optional inner padding token.',
      },
    ],
    accessibilityInvariants: [
      'Maintains logical DOM order matching visual vertical tab order (WCAG 1.3.2 / 2.4.3).',
    ],
    markdocSource: `{% callout type="contract" component="Stack" %}\nUse <Stack gap="space.300"> for predictable vertical rhythm without margin collapse.\n{% /callout %}\n\n\`\`\`tsx\n<Stack gap="space.300">\n  <Text variant="subheading">Settlement Summary</Text>\n  <Text variant="body" color="text.muted">All EUR batches reconciled.</Text>\n</Stack>\n\`\`\``,
    markdocAst: {
      type: 'document',
      children: [
        {
          type: 'tag',
          tag: 'callout',
          attributes: { type: 'contract', component: 'Stack' },
          children: [
            {
              type: 'paragraph',
              content:
                'Use <Stack gap="space.300"> for predictable vertical rhythm without margin collapse.',
            },
          ],
        },
        {
          type: 'fence',
          attributes: { language: 'tsx' },
          content:
            '<Stack gap="space.300">\n  <Text variant="subheading">Settlement Summary</Text>\n  <Text variant="body" color="text.muted">All EUR batches reconciled.</Text>\n</Stack>',
        },
      ],
    },
    canonicalTsx: `<Stack gap="space.300">\n  <Text variant="subheading">Settlement Summary</Text>\n  <Text variant="body" color="text.muted">All EUR batches reconciled.</Text>\n</Stack>`,
  },
  Inline: {
    name: 'Inline',
    category: 'layout',
    summary: 'Responsive horizontal flex container with wrap and alignment tokens.',
    whenToUse: 'Use for toolbars, KPI header rows, badge groups, and modal footer actions.',
    props: [
      {
        name: 'gap',
        type: 'SpacingToken',
        required: false,
        defaultValue: "'space.200'",
        description: 'Horizontal and wrapped row gap token.',
      },
      {
        name: 'alignX',
        type: "'start' | 'center' | 'end' | 'between'",
        required: false,
        defaultValue: "'start'",
        description: 'Main-axis justification.',
      },
      {
        name: 'alignY',
        type: "'start' | 'center' | 'end' | 'stretch'",
        required: false,
        defaultValue: "'center'",
        description: 'Cross-axis alignment.',
      },
      {
        name: 'wrap',
        type: 'boolean',
        required: false,
        defaultValue: 'true',
        description: 'Enables responsive wrapping on narrow mobile viewports.',
      },
    ],
    accessibilityInvariants: [
      'Defaults to `wrap={true}` to prevent horizontal overflow at 390px mobile width.',
    ],
    markdocSource: `{% callout type="contract" component="Inline" %}\nWrap horizontal button bars in <Inline gap="space.200" wrap> for zero horizontal overflow.\n{% /callout %}`,
    markdocAst: {
      type: 'document',
      children: [
        {
          type: 'tag',
          tag: 'callout',
          attributes: { type: 'contract', component: 'Inline' },
          children: [
            {
              type: 'paragraph',
              content:
                'Wrap horizontal button bars in <Inline gap="space.200" wrap> for zero horizontal overflow.',
            },
          ],
        },
      ],
    },
    canonicalTsx: `<Inline alignX="between" alignY="center" gap="space.200">\n  <Text variant="heading">Dispute Queue</Text>\n  <Button variant="primary">Submit Evidence</Button>\n</Inline>`,
  },
  MetricCard: {
    name: 'MetricCard',
    category: 'financial',
    summary:
      'High-craft KPI card with tabular numerals, branded currency/bps formatting, and accessible SVG sparkline.',
    whenToUse:
      'Use for displaying net volume, chargeback rate, authorization rate, and payout KPIs.',
    props: [
      { name: 'label', type: 'string', required: true, description: 'KPI title.' },
      {
        name: 'value',
        type: 'CurrencyAmount | BasisPoints | string',
        required: true,
        description: 'Branded integer minor-unit currency or basis points.',
      },
      {
        name: 'delta',
        type: 'BasisPoints',
        required: false,
        description: 'Period-over-period change in basis points.',
      },
      {
        name: 'sparkline',
        type: 'readonly number[]',
        required: false,
        description: 'Numeric series for inline SVG trend sparkline.',
      },
      {
        name: 'semanticLabel',
        type: 'string',
        required: false,
        description: 'Harbor multi-signal anchor label (e.g. card:net-volume).',
      },
      {
        name: 'anchorId',
        type: 'string',
        required: false,
        description: 'Stable anchor identifier across JSX rewrites.',
      },
    ],
    accessibilityInvariants: [
      'Tabular numerals (`font-variant-numeric: tabular-nums`) prevent layout jitter.',
      'Sparkline SVG carries `role="img"` and descriptive `aria-label`.',
      'Delta badges maintain >= 7.0:1 WCAG AAA contrast.',
    ],
    markdocSource: `{% contract component="MetricCard" wcag="AAA" %}\nAlways pass \`currencyAmount(minorUnits, 'EUR')\` and \`basisPoints(bps)\` — never bare floats.\n{% /contract %}\n\n\`\`\`tsx\n<MetricCard\n  label="Net Volume (Q4)"\n  value={currencyAmount(14285000, 'EUR')}\n  delta={basisPoints(425)}\n  sparkline={[112, 118, 121, 134, 143]}\n  semanticLabel="card:net-volume"\n  anchorId="metric-net-vol-q4"\n/>\n\`\`\``,
    markdocAst: {
      type: 'document',
      children: [
        {
          type: 'tag',
          tag: 'contract',
          attributes: { component: 'MetricCard', wcag: 'AAA' },
          children: [
            {
              type: 'paragraph',
              content:
                "Always pass `currencyAmount(minorUnits, 'EUR')` and `basisPoints(bps)` — never bare floats.",
            },
          ],
        },
        {
          type: 'fence',
          attributes: { language: 'tsx' },
          content:
            '<MetricCard\n  label="Net Volume (Q4)"\n  value={currencyAmount(14285000, \'EUR\')}\n  delta={basisPoints(425)}\n  sparkline={[112, 118, 121, 134, 143]}\n  semanticLabel="card:net-volume"\n  anchorId="metric-net-vol-q4"\n/>',
        },
      ],
    },
    canonicalTsx: `<MetricCard\n  label="Net Volume (Q4)"\n  value={currencyAmount(14285000, 'EUR')}\n  delta={basisPoints(425)}\n  sparkline={[112, 118, 121, 134, 143]}\n  semanticLabel="card:net-volume"\n  anchorId="metric-net-vol-q4"\n/>`,
  },
  TransactionTable: {
    name: 'TransactionTable',
    category: 'financial',
    summary:
      'Keyboard-navigable European ledger grid with loading skeletons, empty state, and status Badges.',
    whenToUse:
      'Use for listing SEPA/card settlements, flagged Radar transactions, and dispute queues.',
    props: [
      {
        name: 'transactions',
        type: 'readonly FinancialTransaction[]',
        required: true,
        description: 'Array of typed transactions with CurrencyAmount values.',
      },
      {
        name: 'loading',
        type: 'boolean',
        required: false,
        defaultValue: 'false',
        description: 'Renders deterministic accessible skeleton placeholders.',
      },
      {
        name: 'onInspectRow',
        type: '(tx: FinancialTransaction) => void',
        required: false,
        description: 'Opens inspection drawer/modal with disambiguated row button.',
      },
      {
        name: 'onPinRow',
        type: '(tx: FinancialTransaction) => void',
        required: false,
        description: 'Captures Harbor multi-signal comment anchor for the row.',
      },
    ],
    accessibilityInvariants: [
      'Scroll wrapper exposes `role="region"` and `tabIndex={0}` for keyboard scrolling.',
      'Rows support `ArrowDown`, `ArrowUp`, `Home`, `End`, and `Enter` navigation.',
      'Every row action button includes transaction ID and merchant in `aria-label` (WCAG 4.1.2).',
    ],
    markdocSource: `{% contract component="TransactionTable" wcag="AAA" %}\nProvides deterministic empty & loading states and disambiguated 44x44px row actions.\n{% /contract %}\n\n\`\`\`tsx\n<TransactionTable\n  transactions={transactions}\n  onInspectRow={(tx) => setSelectedTx(tx)}\n/>\n\`\`\``,
    markdocAst: {
      type: 'document',
      children: [
        {
          type: 'tag',
          tag: 'contract',
          attributes: { component: 'TransactionTable', wcag: 'AAA' },
          children: [
            {
              type: 'paragraph',
              content:
                'Provides deterministic empty & loading states and disambiguated 44x44px row actions.',
            },
          ],
        },
        {
          type: 'fence',
          attributes: { language: 'tsx' },
          content:
            '<TransactionTable\n  transactions={transactions}\n  onInspectRow={(tx) => setSelectedTx(tx)}\n/>',
        },
      ],
    },
    canonicalTsx: `<TransactionTable\n  transactions={transactions}\n  onInspectRow={(tx) => setSelectedTx(tx)}\n/>`,
  },
  ActionModal: {
    name: 'ActionModal',
    category: 'overlay',
    summary:
      'WAI-ARIA compliant modal dialog with focus trap, Escape dismissal, and focus restoration.',
    whenToUse: 'Use for dispute confirmation, fraud escalation, or destructive payout freezes.',
    props: [
      { name: 'open', type: 'boolean', required: true, description: 'Controls dialog visibility.' },
      {
        name: 'onClose',
        type: '() => void',
        required: true,
        description: 'Called on Escape or close button activation.',
      },
      {
        name: 'title',
        type: 'string',
        required: true,
        description: 'Accessible dialog title linked via aria-labelledby.',
      },
      {
        name: 'primaryAction',
        type: '{ label: string; onClick: () => void; variant?: "primary" | "danger" }',
        required: false,
        description: 'Primary confirmation action.',
      },
    ],
    accessibilityInvariants: [
      'Enforces `role="dialog"` and `aria-modal="true"`.',
      'Traps `Tab` / `Shift+Tab` inside focusable controls and restores trigger focus on close.',
    ],
    markdocSource: `{% contract component="ActionModal" wcag="AAA" %}\nGuarantees focus trap, Escape dismissal, and trigger focus restoration.\n{% /contract %}`,
    markdocAst: {
      type: 'document',
      children: [
        {
          type: 'tag',
          tag: 'contract',
          attributes: { component: 'ActionModal', wcag: 'AAA' },
          children: [
            {
              type: 'paragraph',
              content: 'Guarantees focus trap, Escape dismissal, and trigger focus restoration.',
            },
          ],
        },
      ],
    },
    canonicalTsx: `<ActionModal\n  open={isOpen}\n  onClose={handleClose}\n  title="Freeze Settlement Payout"\n  description="Hold SEPA settlement for tx_99482 pending Radar review."\n  primaryAction={{ label: 'Freeze Payout', onClick: handleConfirm, variant: 'danger' }}\n/>`,
  },
  FilterBar: {
    name: 'FilterBar',
    category: 'financial',
    summary: 'Accessible status toggle group and labeled search input.',
    whenToUse:
      'Use above TransactionTable to filter payment states without orphaned ARIA tab roles.',
    props: [
      {
        name: 'groupLabel',
        type: 'string',
        required: true,
        description: 'Accessible name for role="group".',
      },
      {
        name: 'options',
        type: 'readonly FilterOption[]',
        required: true,
        description: 'Toggle filter options.',
      },
      {
        name: 'selectedValue',
        type: 'string',
        required: true,
        description: 'Active filter value.',
      },
      {
        name: 'onSelect',
        type: '(value: string) => void',
        required: true,
        description: 'Filter selection callback.',
      },
    ],
    accessibilityInvariants: [
      'Uses `role="group"` with `aria-pressed` toggle buttons (never orphaned `role="tab"`).',
      'All pills enforce minimum `44x44px` hit target and WCAG 2.5.3 Label in Name.',
    ],
    markdocSource: `{% contract component="FilterBar" wcag="AAA" %}\nUses aria-pressed toggle buttons (>=44x44px) and explicit search labels.\n{% /contract %}`,
    markdocAst: {
      type: 'document',
      children: [
        {
          type: 'tag',
          tag: 'contract',
          attributes: { component: 'FilterBar', wcag: 'AAA' },
          children: [
            {
              type: 'paragraph',
              content: 'Uses aria-pressed toggle buttons (>=44x44px) and explicit search labels.',
            },
          ],
        },
      ],
    },
    canonicalTsx: `<FilterBar\n  groupLabel="Settlement status"\n  options={[{ value: 'all', label: 'All' }, { value: 'disputed', label: 'Disputed' }]}\n  selectedValue={filter}\n  onSelect={setFilter}\n/>`,
  },
  SpinnakerThemeProvider: {
    name: 'SpinnakerThemeProvider',
    category: 'theming',
    summary: 'CSP-safe local subtree theme boundary scoping CSS custom properties.',
    whenToUse:
      'Wrap embedded legacy widgets (`classic-compat`) or checkout previews (`merchant-checkout`) inside a `modern-ledger` shell.',
    props: [
      {
        name: 'theme',
        type: "'modern-ledger' | 'classic-compat' | 'merchant-checkout'",
        required: false,
        defaultValue: "'modern-ledger'",
        description: 'Target semantic theme palette.',
      },
      {
        name: 'mode',
        type: "'root' | 'subtree'",
        required: false,
        defaultValue: "'subtree'",
        description: 'Subtree isolation mode prevents global CSS leakage.',
      },
    ],
    accessibilityInvariants: [
      'All 3 theme palettes are unit-tested for >= 7.0:1 WCAG AAA text contrast.',
      'Zero runtime <style> injection (100% CSP style-src self compliant).',
    ],
    markdocSource: `{% contract component="SpinnakerThemeProvider" csp="strict" %}\nScopes CSS variables via \`data-spinnaker-theme\` without global overrides.\n{% /contract %}`,
    markdocAst: {
      type: 'document',
      children: [
        {
          type: 'tag',
          tag: 'contract',
          attributes: { component: 'SpinnakerThemeProvider', csp: 'strict' },
          children: [
            {
              type: 'paragraph',
              content: 'Scopes CSS variables via `data-spinnaker-theme` without global overrides.',
            },
          ],
        },
      ],
    },
    canonicalTsx: `<SpinnakerThemeProvider mode="subtree" theme="classic-compat">\n  <LegacyDisputePanel />\n</SpinnakerThemeProvider>`,
  },
};

export interface ProgressiveSkillNode {
  id: string;
  path: string;
  title: string;
  summary: string;
  tokens: number;
  content: string;
}

export const PROGRESSIVE_SKILL_TREE: readonly ProgressiveSkillNode[] = [
  {
    id: 'router',
    path: 'skills/spinnaker-ui/SKILL.md',
    title: 'Progressive Disclosure Router',
    summary: 'Lightweight intent table routing agents to only the needed sub-skill and MCP tool.',
    tokens: 185,
    content: `# Spinnaker UI Engineering Skill\n\n| Task Intent | Load Reference | MCP Tool |\n|---|---|---|\n| Page layout, spacing, keylines | references/layout-primitives.md | spinnaker_get_component_contract |\n| Embedded legacy/checkout themes | references/subtree-theming.md | spinnaker_resolve_theme_tokens |\n| KPIs, currency, tables, modals, a11y | references/data-display-and-a11y.md | spinnaker_get_component_contract |\n| Hard-steer JSX verification | — | spinnaker_verify_ui_snippet |`,
  },
  {
    id: 'layout',
    path: 'skills/spinnaker-ui/references/layout-primitives.md',
    title: 'Layout Primitives Reference',
    summary:
      'Contracts for Box, Stack, Inline, Text, Button, spacing scale, and fractional widths.',
    tokens: 240,
    content: `# Layout Primitives\n- Use <Box>, <Stack>, <Inline>, <Text>, <Button> instead of <div>/<span>/<button>.\n- Spacing: space.0 .. space.1200\n- Widths: auto | full | 1/2 | 1/3 | 2/3 | 1/4 | 3/4`,
  },
  {
    id: 'theming',
    path: 'skills/spinnaker-ui/references/subtree-theming.md',
    title: 'Subtree Theming Reference',
    summary:
      'CSP-safe data-spinnaker-theme scoping for modern-ledger, classic-compat, and merchant-checkout.',
    tokens: 195,
    content: `# Subtree Theming\n- Wrap legacy or checkout islands with <SpinnakerThemeProvider mode="subtree" theme="classic-compat | merchant-checkout">.\n- Resolves static --sp-* CSS variables with zero runtime style injection.`,
  },
  {
    id: 'data-a11y',
    path: 'skills/spinnaker-ui/references/data-display-and-a11y.md',
    title: 'Data Display & WCAG AAA Reference',
    summary:
      'CurrencyAmount/BasisPoints minor-unit integers, MetricCard, TransactionTable, ActionModal, FilterBar, and AAA invariants.',
    tokens: 265,
    content: `# Data Display & A11y\n- Always wrap monetary values in currencyAmount(minorUnits, currency) and rates in basisPoints(bps).\n- Minimum 44x44px hit targets, >= 7.0:1 text contrast, Label in Name, focus trap on ActionModal.`,
  },
];

export const MONOLITHIC_PROMPT_TOKENS = 1840;
