import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  ActionModal,
  basisPoints,
  currencyAmount,
  FilterBar,
  type FinancialTransaction,
  formatBasisPoints,
  formatCurrency,
  MetricCard,
  TransactionTable,
} from '../index.js';

const MOCK_TXS: FinancialTransaction[] = [
  {
    id: 'tx_99481',
    merchant: 'Nordic Rail GmbH',
    method: 'SEPA Instant',
    amount: currencyAmount(184500, 'EUR'),
    status: 'succeeded',
    riskScore: 12,
    timestampIso: '2026-12-02T14:20:00Z',
  },
  {
    id: 'tx_99482',
    merchant: 'Atelier Lyon SAS',
    method: '3DS2 Card',
    amount: currencyAmount(42900, 'EUR'),
    status: 'disputed',
    riskScore: 78,
    timestampIso: '2026-12-02T14:12:00Z',
  },
];

describe('@spinnaker/ui financial types and components', () => {
  it('enforces integer minor units for CurrencyAmount and BasisPoints', () => {
    const amount = currencyAmount(12999, 'EUR');
    expect(formatCurrency(amount, 'en-IE')).toContain('129.99');

    const delta = basisPoints(425);
    expect(formatBasisPoints(delta, 'en-IE', 'percent', true)).toBe('+4.25%');
    expect(formatBasisPoints(delta, 'en-IE', 'bps', true)).toBe('+425 bps');

    expect(() => currencyAmount(129.99, 'EUR')).toThrow(RangeError);
    expect(() => basisPoints(4.25)).toThrow(RangeError);
  });

  it('renders MetricCard with tabular formatted currency, delta badge, and accessible sparkline', () => {
    render(
      <MetricCard
        label="Net Volume"
        value={currencyAmount(14285000, 'EUR')}
        delta={basisPoints(425)}
        sparkline={[100, 110, 125]}
        semanticLabel="card:net-volume"
        anchorId="metric-net-vol-q4"
      />,
    );

    expect(screen.getByText('Net Volume')).toBeInTheDocument();
    expect(screen.getByText(/\+4\.25%/)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Net Volume trend sparkline' })).toBeInTheDocument();
  });

  it('supports TransactionTable keyboard navigation, empty state, and loading skeleton', async () => {
    const user = userEvent.setup();
    const onInspect = vi.fn();

    const { rerender } = render(
      <TransactionTable transactions={MOCK_TXS} onInspectRow={onInspect} />,
    );

    const region = screen.getByRole('region', { name: 'European settlement transactions' });
    expect(region).toHaveAttribute('tabindex', '0');

    await user.click(screen.getByRole('button', { name: 'Inspect tx_99481 (Nordic Rail GmbH)' }));
    expect(onInspect).toHaveBeenCalledWith(MOCK_TXS[0]);

    rerender(<TransactionTable transactions={[]} />);
    expect(screen.getByText('No matching transactions')).toBeInTheDocument();

    rerender(<TransactionTable transactions={[]} loading />);
    expect(
      screen.getByRole('region', { name: 'Loading financial transactions' }),
    ).toBeInTheDocument();
  });

  it('handles ActionModal Escape dismissal and WAI-ARIA dialog semantics', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <ActionModal
        open
        onClose={onClose}
        title="Dispute Triage"
        description="Review chargeback evidence before submitting SEPA representment."
        primaryAction={{ label: 'Submit Evidence', onClick: onClose }}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'Dispute Triage' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders FilterBar with aria-pressed toggle buttons and search input', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onSearchChange = vi.fn();

    render(
      <FilterBar
        groupLabel="Status"
        options={[
          { value: 'all', label: 'All' },
          { value: 'disputed', label: 'Disputed' },
        ]}
        selectedValue="all"
        onSelect={onSelect}
        searchQuery=""
        onSearchChange={onSearchChange}
      />,
    );

    const allBtn = screen.getByRole('button', { name: 'All filter' });
    expect(allBtn).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: 'Disputed filter' }));
    expect(onSelect).toHaveBeenCalledWith('disputed');

    await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'Nordic');
    expect(onSearchChange).toHaveBeenCalled();
  });
});
