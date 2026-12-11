import { type KeyboardEvent, useRef, useState } from 'react';
import { type CurrencyAmount, formatCurrency } from '../financial/currency.js';
import { Badge, type BadgeStatus } from '../primitives/Badge.js';
import { Box } from '../primitives/Box.js';
import { Button } from '../primitives/Button.js';
import { Inline } from '../primitives/Inline.js';
import { Stack } from '../primitives/Stack.js';
import { Text } from '../primitives/Text.js';

export type TransactionStatus = Exclude<BadgeStatus, 'neutral'>;

export interface FinancialTransaction {
  readonly id: string;
  readonly merchant: string;
  readonly method: string;
  readonly amount: CurrencyAmount;
  readonly status: TransactionStatus;
  readonly riskScore: number;
  readonly timestampIso: string;
}

export interface TransactionTableLabels {
  regionLabel: string;
  colId: string;
  colMerchant: string;
  colMethod: string;
  colAmount: string;
  colStatus: string;
  colRisk: string;
  colActions: string;
  inspectPrefix: string;
  pinPrefix?: string;
  emptyTitle: string;
  emptyDescription: string;
  loadingLabel: string;
  statusLabels: Record<TransactionStatus, string>;
}

export const DEFAULT_TRANSACTION_TABLE_LABELS: TransactionTableLabels = {
  regionLabel: 'European settlement transactions',
  colId: 'Transaction',
  colMerchant: 'Merchant',
  colMethod: 'Rail',
  colAmount: 'Amount',
  colStatus: 'Status',
  colRisk: 'Risk',
  colActions: 'Actions',
  inspectPrefix: 'Inspect',
  pinPrefix: 'Pin',
  emptyTitle: 'No matching transactions',
  emptyDescription: 'Adjust your status filter or search query to view European payment flows.',
  loadingLabel: 'Loading financial transactions',
  statusLabels: {
    succeeded: 'Succeeded',
    disputed: 'Disputed',
    refunded: 'Refunded',
    flagged: 'Flagged',
  },
};

export interface TransactionTableProps {
  transactions: readonly FinancialTransaction[];
  locale?: string;
  loading?: boolean;
  labels?: Partial<TransactionTableLabels>;
  onInspectRow?: (transaction: FinancialTransaction) => void;
  onPinRow?: (transaction: FinancialTransaction) => void;
  selectedRowId?: string | null;
  semanticLabel?: string;
  anchorId?: string;
}

export function TransactionTable({
  transactions,
  locale = 'en-IE',
  loading = false,
  labels: customLabels,
  onInspectRow,
  onPinRow,
  selectedRowId,
  semanticLabel,
  anchorId,
}: TransactionTableProps) {
  const labels: TransactionTableLabels = {
    ...DEFAULT_TRANSACTION_TABLE_LABELS,
    ...customLabels,
    statusLabels: {
      ...DEFAULT_TRANSACTION_TABLE_LABELS.statusLabels,
      ...customLabels?.statusLabels,
    },
  };

  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const rowRefs = useRef<Array<HTMLTableRowElement | null>>([]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (transactions.length === 0) return;

    let nextIndex = focusedIndex;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      nextIndex = Math.min(transactions.length - 1, focusedIndex + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      nextIndex = Math.max(0, focusedIndex - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      nextIndex = 0;
    } else if (event.key === 'End') {
      event.preventDefault();
      nextIndex = transactions.length - 1;
    } else if (event.key === 'Enter' && onInspectRow) {
      const activeTx = transactions[focusedIndex];
      if (activeTx) {
        event.preventDefault();
        onInspectRow(activeTx);
      }
      return;
    } else {
      return;
    }

    setFocusedIndex(nextIndex);
    rowRefs.current[nextIndex]?.focus();
  };

  if (loading) {
    return (
      <Box
        role="region"
        aria-label={labels.loadingLabel}
        padding="space.400"
        backgroundColor="surface.primary"
        keyline="default"
        radius="radius.md"
      >
        <Stack gap="space.300">
          <Text variant="caption" color="text.muted">
            {labels.loadingLabel}
          </Text>
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="sp-table-skeleton-bar" aria-hidden="true" />
          ))}
        </Stack>
      </Box>
    );
  }

  if (transactions.length === 0) {
    return (
      <Box
        role="region"
        aria-label={labels.regionLabel}
        padding="space.600"
        backgroundColor="surface.primary"
        keyline="default"
        radius="radius.md"
      >
        <Stack gap="space.150" alignX="center">
          <Text as="h3" variant="subheading" color="text.primary">
            {labels.emptyTitle}
          </Text>
          <Text variant="body" color="text.muted">
            {labels.emptyDescription}
          </Text>
        </Stack>
      </Box>
    );
  }

  return (
    <section
      className="sp-table-region"
      aria-label={labels.regionLabel}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: Required for WCAG scrollable-region-focusable on horizontal ledger overflow
      tabIndex={0}
      onKeyDown={handleKeyDown}
      data-spinnaker-anchor={semanticLabel}
      data-spinnaker-id={anchorId}
    >
      <table className="sp-table">
        <thead>
          <tr>
            <th scope="col">{labels.colId}</th>
            <th scope="col">{labels.colMerchant}</th>
            <th scope="col">{labels.colMethod}</th>
            <th scope="col">{labels.colAmount}</th>
            <th scope="col">{labels.colStatus}</th>
            <th scope="col">{labels.colRisk}</th>
            {onInspectRow || onPinRow ? <th scope="col">{labels.colActions}</th> : null}
          </tr>
        </thead>
        <tbody>
          {transactions.map((tx, idx) => {
            const isSelected = selectedRowId === tx.id;
            return (
              <tr
                key={tx.id}
                ref={(el) => {
                  rowRefs.current[idx] = el;
                }}
                tabIndex={idx === focusedIndex ? 0 : -1}
                data-active={isSelected ? 'true' : 'false'}
                data-spinnaker-list-key={tx.id}
                data-spinnaker-anchor={`row:${tx.id}`}
                onFocus={() => setFocusedIndex(idx)}
              >
                <td>
                  <Text as="span" variant="mono" color="text.primary">
                    {tx.id}
                  </Text>
                </td>
                <td>{tx.merchant}</td>
                <td>{tx.method}</td>
                <td>
                  <Text as="span" variant="body" color="text.primary" tabular>
                    {formatCurrency(tx.amount, locale)}
                  </Text>
                </td>
                <td>
                  <Badge status={tx.status}>{labels.statusLabels[tx.status]}</Badge>
                </td>
                <td>
                  <Text as="span" variant="mono" color="text.secondary" tabular>
                    {`${tx.riskScore}/100`}
                  </Text>
                </td>
                {onInspectRow || onPinRow ? (
                  <td>
                    <Inline gap="space.150" wrap={false}>
                      {onInspectRow ? (
                        <Button
                          variant="secondary"
                          onClick={() => onInspectRow(tx)}
                          aria-label={`${labels.inspectPrefix} ${tx.id} (${tx.merchant})`}
                        >
                          {labels.inspectPrefix}
                        </Button>
                      ) : null}
                      {onPinRow ? (
                        <Button
                          variant={isSelected ? 'primary' : 'ghost'}
                          onClick={() => onPinRow(tx)}
                          aria-label={`${labels.pinPrefix ?? 'Pin'} ${tx.id}`}
                        >
                          {labels.pinPrefix ?? 'Pin'}
                        </Button>
                      ) : null}
                    </Inline>
                  </td>
                ) : null}
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
