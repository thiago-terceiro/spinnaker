export interface AnalyzerSample {
  readonly id: 'raw-primitives' | 'hardcoded-styles' | 'financial-values' | 'compliant';
  readonly filePath: string;
  readonly labelKey:
    | 'analyzerSampleRawLabel'
    | 'analyzerSampleStylesLabel'
    | 'analyzerSampleFinanceLabel'
    | 'analyzerSampleCompliantLabel';
  readonly descriptionKey:
    | 'analyzerSampleRawDesc'
    | 'analyzerSampleStylesDesc'
    | 'analyzerSampleFinanceDesc'
    | 'analyzerSampleCompliantDesc';
  readonly code: string;
}

const RAW_PRIMITIVES_SAMPLE: AnalyzerSample = {
  id: 'raw-primitives',
  filePath: 'CheckoutSummaryCard.tsx',
  labelKey: 'analyzerSampleRawLabel',
  descriptionKey: 'analyzerSampleRawDesc',
  code: [
    'export function CheckoutSummaryCard() {',
    '  return (',
    '    <div className="flex flex-col gap-3 p-4 bg-white rounded-lg border">',
    '      <span style={{ color: "#0f172a" }}>SEPA Batch #418</span>',
    '      <button type="button">Confirm Settlement</button>',
    '    </div>',
    '  );',
    '}',
  ].join('\n'),
};

const STYLES_SAMPLE: AnalyzerSample = {
  id: 'hardcoded-styles',
  filePath: 'SettlementBanner.tsx',
  labelKey: 'analyzerSampleStylesLabel',
  descriptionKey: 'analyzerSampleStylesDesc',
  code: [
    'export function SettlementBanner() {',
    '  return (',
    '    <div style={{ padding: "16px", backgroundColor: "#ffffff" }}>',
    '      <span style={{ color: "#635bff", fontWeight: 700 }}>',
    '        Payout window opens at 14:00 CET',
    '      </span>',
    '    </div>',
    '  );',
    '}',
  ].join('\n'),
};

export const ANALYZER_SAMPLES: readonly AnalyzerSample[] = [
  RAW_PRIMITIVES_SAMPLE,
  STYLES_SAMPLE,
  {
    id: 'financial-values',
    filePath: 'InvoiceRow.tsx',
    labelKey: 'analyzerSampleFinanceLabel',
    descriptionKey: 'analyzerSampleFinanceDesc',
    code: [
      'export function InvoiceRow() {',
      '  return (',
      '    <Box padding="space.300" backgroundColor="surface.primary">',
      '      <MetricCard label="Invoice Total" value={129.99} delta={-1.25} />',
      '      <Text>429.00</Text>',
      '    </Box>',
      '  );',
      '}',
    ].join('\n'),
  },
  {
    id: 'compliant',
    filePath: 'VerifiedPayoutCard.tsx',
    labelKey: 'analyzerSampleCompliantLabel',
    descriptionKey: 'analyzerSampleCompliantDesc',
    code: [
      'export function VerifiedPayoutCard() {',
      '  const netPayout = currencyAmount(48250, "EUR");',
      '  const feeDelta = basisPoints(325);',
      '',
      '  return (',
      '    <Box padding="space.400" backgroundColor="surface.primary" keyline="default" radius="radius.md">',
      '      <Stack gap="space.200">',
      '        <MetricCard label="Net Payout" value={netPayout} delta={feeDelta} />',
      '        <Inline gap="space.150" alignY="center">',
      '          <Badge status="succeeded">Verified</Badge>',
      '          <Button type="button" variant="primary">Release Batch</Button>',
      '        </Inline>',
      '      </Stack>',
      '    </Box>',
      '  );',
      '}',
    ].join('\n'),
  },
];

export const DEFAULT_ANALYZER_SAMPLE: AnalyzerSample = RAW_PRIMITIVES_SAMPLE;
