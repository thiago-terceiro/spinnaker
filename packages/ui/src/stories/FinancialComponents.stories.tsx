import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import {
  ActionModal,
  Badge,
  Box,
  Button,
  basisPoints,
  currencyAmount,
  FilterBar,
  type FinancialTransaction,
  Inline,
  MetricCard,
  Stack,
  Text,
  TransactionTable,
} from '../index.js';

const meta: Meta = {
  title: 'Spinnaker/Financial System',
};

export default meta;

const SAMPLE_TXS: FinancialTransaction[] = [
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
  {
    id: 'tx_99483',
    merchant: 'Thames Logistics Ltd',
    method: 'Faster Payments',
    amount: currencyAmount(91250, 'GBP'),
    status: 'flagged',
    riskScore: 91,
    timestampIso: '2026-12-02T13:55:00Z',
  },
];

export const PrimitivesAndBadges: StoryObj = {
  render: () => (
    <Box padding="space.400" backgroundColor="surface.primary" keyline="default" radius="radius.md">
      <Stack gap="space.300">
        <Text as="h2" variant="heading">
          Spinnaker Layout & Status Primitives
        </Text>
        <Inline gap="space.200">
          <Badge status="succeeded">Succeeded</Badge>
          <Badge status="disputed">Disputed</Badge>
          <Badge status="refunded">Refunded</Badge>
          <Badge status="flagged">Flagged</Badge>
        </Inline>
        <Inline gap="space.200">
          <Button variant="primary">Approve Settlement</Button>
          <Button variant="secondary">Export CSV</Button>
          <Button variant="danger">Freeze Payout</Button>
        </Inline>
      </Stack>
    </Box>
  ),
};

export const KpiMetricCard: StoryObj = {
  render: () => (
    <MetricCard
      label="Net EUR Settlement Volume"
      value={currencyAmount(14285000, 'EUR')}
      delta={basisPoints(425)}
      deltaLabel="vs. prior 7d window"
      sparkline={[112, 118, 121, 119, 134, 139, 143]}
      semanticLabel="card:net-volume"
      anchorId="metric-net-vol-q4"
    />
  ),
};

export const LedgerAndFilterWorkflow: StoryObj = {
  render: () => {
    const [statusFilter, setStatusFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [inspected, setInspected] = useState<FinancialTransaction | null>(null);

    const visible = SAMPLE_TXS.filter((tx) => {
      const matchesStatus = statusFilter === 'all' || tx.status === statusFilter;
      const matchesSearch =
        search.trim() === '' ||
        tx.id.toLowerCase().includes(search.toLowerCase()) ||
        tx.merchant.toLowerCase().includes(search.toLowerCase());
      return matchesStatus && matchesSearch;
    });

    return (
      <Stack gap="space.400">
        <FilterBar
          groupLabel="Settlement status"
          options={[
            { value: 'all', label: 'All' },
            { value: 'succeeded', label: 'Succeeded' },
            { value: 'disputed', label: 'Disputed' },
            { value: 'flagged', label: 'Flagged' },
          ]}
          selectedValue={statusFilter}
          onSelect={setStatusFilter}
          searchQuery={search}
          onSearchChange={setSearch}
          onReset={() => {
            setStatusFilter('all');
            setSearch('');
          }}
        />
        <TransactionTable transactions={visible} onInspectRow={(tx) => setInspected(tx)} />
        <ActionModal
          open={inspected !== null}
          onClose={() => setInspected(null)}
          title={inspected ? `Inspect ${inspected.id}` : ''}
          description={inspected ? `${inspected.merchant} — Risk ${inspected.riskScore}/100` : ''}
          primaryAction={{
            label: 'Confirm Triage',
            onClick: () => setInspected(null),
          }}
        />
      </Stack>
    );
  },
};
