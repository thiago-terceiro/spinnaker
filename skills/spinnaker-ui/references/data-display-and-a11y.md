# Data Display, Financial Types & WCAG AAA Reference

## Branded Financial Types (No Bare Numbers)
Never pass JavaScript `number` floats to monetary or percentage props. Construct branded minor-unit integer values:
```tsx
import { currencyAmount, basisPoints, formatCurrency } from '@spinnaker/ui';

const netVolume = currencyAmount(14285000, 'EUR'); // €142,850.00
const delta = basisPoints(425);                    // +4.25%
```

## Financial Components
- **`<MetricCard>`**: `label`, `value: CurrencyAmount | BasisPoints | string`, `delta?: BasisPoints`, `sparkline?: number[]`, `sparklineLabel?: string`, `anchorId?: string`. Renders tabular numerals (`font-variant-numeric: tabular-nums`).
- **`<TransactionTable>`**: `transactions`, `columns` or built-in financial schema, `loading?: boolean`, `emptyTitle`, `emptyDescription`, `onInspectRow?: (tx) => void`. Wrapped in focusable `role="region" tabIndex={0}` with `ArrowDown`/`ArrowUp`/`Home`/`End` keyboard navigation and `<Badge status="succeeded | disputed | refunded | flagged">`.
- **`<ActionModal>`**: `open`, `onClose`, `title`, `description`, `primaryAction`, `secondaryAction`. Enforces `role="dialog"`, `aria-modal="true"`, keyboard focus trap, `Escape` close, and focus restoration.
- **`<FilterBar>`**: `options`, `selectedValue`, `onSelect`, `searchQuery`, `onSearchChange`, `resetLabel`, `onReset`. Uses `role="group"` with `aria-pressed` toggle buttons (>= 44x44px hit targets).

## Mandatory WCAG 2.1 / 2.2 Level AAA Invariants
- **Touch Target Size**: Every interactive control MUST measure >= `44x44px`.
- **Contrast**: Normal text >= `7.0:1`, large/bold text >= `4.5:1`, borders/focus rings >= `3.0:1`.
- **Label in Name (WCAG 2.5.3)**: Visible text MUST appear at the start of `aria-label`.
- **Disambiguation (WCAG 4.1.2)**: Per-row action buttons MUST include the transaction/item ID in `aria-label` (e.g., `Inspect tx_99481`).
