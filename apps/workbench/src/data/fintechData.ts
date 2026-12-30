import { basisPoints, currencyAmount, type FinancialTransaction } from '@spinnaker/ui';

export interface SteeringScenario {
  readonly id: string;
  readonly prompt: string;
  readonly loadedSkills: readonly string[];
  readonly loadedSkillTokens: number;
  readonly monolithicTokens: number;
  readonly targetComponent: 'ActionModal' | 'TransactionTable' | 'MetricCard';
  readonly unsteeredCode: string;
  readonly baselineDefects: readonly string[];
  readonly steeredDraftBeforeLint: string;
}

export const STEERING_SCENARIOS: readonly SteeringScenario[] = [
  {
    id: 'radar-fraud-triage',
    prompt: 'Build a Radar Fraud Triage Drawer with transaction risk breakdown and dispute action',
    loadedSkills: [
      'skills/spinnaker-ui/SKILL.md',
      'references/data-display-and-a11y.md',
      'references/layout-primitives.md',
    ],
    loadedSkillTokens: 690,
    monolithicTokens: 1840,
    targetComponent: 'ActionModal',
    unsteeredCode: `<div className="p-4 bg-white rounded-lg border" style={{ color: '#635bff' }}>
  <span>Radar Risk Score: 78</span>
  <div>142.85</div>
  <button onClick={handleEscalate}>Escalate</button>
</div>`,
    baselineDefects: [
      'Uses raw <div>, <span>, and <button> instead of @spinnaker/ui primitives',
      'Hardcodes #635bff blurple hex (3.8:1 contrast — fails WCAG AAA >= 7.0:1)',
      'Renders bare decimal float 142.85 instead of integer CurrencyAmount minor units',
      'Missing role="dialog", aria-modal="true", focus trap, and Escape handling',
    ],
    steeredDraftBeforeLint: `<div className="p-4 bg-white rounded-lg border">
  <Text variant="heading">Radar Fraud Triage — tx_99482</Text>
  <MetricCard label="Disputed Exposure" value={429.00} delta={-12.50} />
  <button onClick={openTriage}>Inspect Risk Breakdown</button>
</div>`,
  },
  {
    id: 'sepa-payout-ledger',
    prompt:
      'Create a European SEPA Instant Settlement Ledger with status filter pills and keyboard grid',
    loadedSkills: ['skills/spinnaker-ui/SKILL.md', 'references/data-display-and-a11y.md'],
    loadedSkillTokens: 450,
    monolithicTokens: 1840,
    targetComponent: 'TransactionTable',
    unsteeredCode: `<div className="flex gap-2 bg-indigo-50 p-4">
  <span style={{ color: '#635bff' }}>SEPA Settlement</span>
  <div>1845.00</div>
  <button>Filter</button>
</div>`,
    baselineDefects: [
      'Uses Tailwind flex/gap-2/p-4 utility classes and hardcoded #635bff color',
      'Orphaned clickable <div> rows with no role="region" or keyboard navigation',
      'Unbranded float 1845.00 risks IEEE-754 rounding drift in multi-currency EUR/GBP ledgers',
      'Repeated "Inspect" row buttons lack transaction ID disambiguation (WCAG 4.1.2)',
    ],
    steeredDraftBeforeLint: `<div className="p-4 bg-white keyline-default">
  <Text variant="subheading">SEPA Instant Settlements</Text>
  <Box padding="space.200">1845.00</Box>
</div>`,
  },
  {
    id: 'q4-net-volume-kpi',
    prompt: 'Render a Net EUR Settlement Volume KPI Card with basis-point delta and sparkline',
    loadedSkills: [
      'skills/spinnaker-ui/SKILL.md',
      'references/layout-primitives.md',
      'references/data-display-and-a11y.md',
    ],
    loadedSkillTokens: 690,
    monolithicTokens: 1840,
    targetComponent: 'MetricCard',
    unsteeredCode: `<div className="p-6 bg-white rounded-xl border">
  <span style={{ color: '#635bff' }}>Net Volume</span>
  <div>142850.00</div>
  <span>+4.25%</span>
</div>`,
    baselineDefects: [
      'Missing font-variant-numeric: tabular-nums causes numeric width jitter',
      'Bare decimal string 142850.00 bypasses Intl.NumberFormat locale & currency rules',
      'Hardcoded #635bff text fails WCAG 1.4.6 AAA (>= 7.0:1 contrast)',
      'SVG sparkline lacks role="img" and descriptive aria-label',
    ],
    steeredDraftBeforeLint: `<Box padding="space.400" backgroundColor="surface.primary">
  <MetricCard label="Net Volume (Q4)" value={142850.00} delta={4.25} />
</Box>`,
  },
];

export const EUROPEAN_TRANSACTIONS: readonly FinancialTransaction[] = [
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
  {
    id: 'tx_99484',
    merchant: 'Helvetia Watch AG',
    method: 'SEPA Credit',
    amount: currencyAmount(310400, 'CHF'),
    status: 'refunded',
    riskScore: 24,
    timestampIso: '2026-12-02T13:30:00Z',
  },
];

export const Q4_KPI_SPARKLINE = [118, 121, 119, 126, 134, 139, 143] as const;

export const NET_VOLUME_KPI = {
  value: currencyAmount(14285000, 'EUR'),
  delta: basisPoints(425),
};

export const DISPUTED_EXPOSURE_KPI = {
  value: currencyAmount(42900, 'EUR'),
  delta: basisPoints(-125),
};

export const LEGACY_BOOTSTRAP_SNIPPET = `<div class="panel panel-default" style="border: 1px solid #ccc; padding: 14px;">
  <div class="panel-heading" style="background: #f5f5f5;">
    <span class="label label-warning">Dispute Open</span>
    <strong>tx_99482 — €429.00</strong>
  </div>
  <div class="panel-body">
    <p>Cardholder claims unrecognized 3DS2 charge.</p>
    <button class="btn btn-primary btn-xs" onclick="submitEvidence()">Submit Evidence</button>
  </div>
</div>`;

export const MIGRATED_SPINNAKER_SNIPPET = `<SpinnakerThemeProvider mode="subtree" theme="classic-compat">
  <Box padding="space.400" backgroundColor="surface.primary" keyline="default" radius="radius.md">
    <Stack gap="space.200">
      <Inline alignX="between" alignY="center" gap="space.200">
        <Badge status="disputed">Dispute Open</Badge>
        <Text variant="mono" tabular>{formatCurrency(currencyAmount(42900, 'EUR'))}</Text>
      </Inline>
      <Text variant="body" color="text.secondary">
        Cardholder claims unrecognized 3DS2 charge on tx_99482.
      </Text>
      <Inline alignX="end">
        <Button variant="primary" onClick={submitEvidence}>Submit Evidence</Button>
      </Inline>
    </Stack>
  </Box>
</SpinnakerThemeProvider>`;
