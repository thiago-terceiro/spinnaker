import type { WidthFractionToken } from '@spinnaker/tokens';
import {
  type BasisPoints,
  type CurrencyAmount,
  formatBasisPoints,
  formatCurrency,
  isBasisPoints,
  isCurrencyAmount,
} from '../financial/currency.js';
import { Badge } from '../primitives/Badge.js';
import { Box } from '../primitives/Box.js';
import { Button } from '../primitives/Button.js';
import { Inline } from '../primitives/Inline.js';
import { Stack } from '../primitives/Stack.js';
import { Text } from '../primitives/Text.js';

export interface MetricCardProps {
  id?: string;
  label: string;
  value: CurrencyAmount | BasisPoints | string;
  delta?: BasisPoints;
  deltaLabel?: string;
  sparkline?: readonly number[];
  sparklineLabel?: string;
  locale?: string;
  width?: WidthFractionToken;
  semanticLabel?: string;
  anchorId?: string;
  selected?: boolean;
  onPinSelect?: () => void;
  pinActionLabel?: string;
}

function buildSparklinePoints(values: readonly number[], width = 120, height = 32): string {
  if (values.length === 0) return '';
  if (values.length === 1) return `0,${height / 2} ${width},${height / 2}`;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  return values
    .map((val, idx) => {
      const x = (idx / (values.length - 1)) * width;
      const y = height - 4 - ((val - min) / range) * (height - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export function MetricCard({
  id,
  label,
  value,
  delta,
  deltaLabel,
  sparkline,
  sparklineLabel,
  locale = 'en-IE',
  width,
  semanticLabel,
  anchorId,
  selected = false,
  onPinSelect,
  pinActionLabel,
}: MetricCardProps) {
  const formattedValue = isCurrencyAmount(value)
    ? formatCurrency(value, locale)
    : isBasisPoints(value)
      ? formatBasisPoints(value, locale, 'percent', false)
      : value;

  const deltaStatus = delta === undefined ? 'neutral' : delta.bps >= 0 ? 'succeeded' : 'flagged';

  const points = sparkline ? buildSparklinePoints(sparkline) : '';

  return (
    <Box
      as="article"
      id={id}
      padding="space.400"
      backgroundColor={selected ? 'surface.accentSubtle' : 'surface.primary'}
      keyline={selected ? 'accent' : 'default'}
      radius="radius.md"
      elevation="elevation.xs"
      width={width}
      data-spinnaker-anchor={semanticLabel}
      data-spinnaker-id={anchorId}
    >
      <Stack gap="space.200">
        <Inline alignX="between" alignY="center" gap="space.200">
          <Text as="span" variant="caption" color="text.muted">
            {label}
          </Text>
          {delta ? (
            <Badge
              status={deltaStatus}
              aria-label={`Change ${formatBasisPoints(delta, locale, 'percent', true)}`}
            >
              {formatBasisPoints(delta, locale, 'percent', true)}
            </Badge>
          ) : null}
        </Inline>

        <Inline alignX="between" alignY="end" gap="space.300">
          <Stack gap="space.050">
            <Text as="p" variant="display" color="text.primary" tabular>
              {formattedValue}
            </Text>
            {deltaLabel ? (
              <Text as="span" variant="caption" color="text.muted">
                {deltaLabel}
              </Text>
            ) : null}
          </Stack>

          {sparkline && sparkline.length > 0 ? (
            <svg
              width={120}
              height={32}
              viewBox="0 0 120 32"
              role="img"
              aria-label={sparklineLabel ?? `${label} trend sparkline`}
            >
              <polyline
                fill="none"
                stroke="var(--sp-accent-primary)"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                points={points}
              />
            </svg>
          ) : null}
        </Inline>

        {onPinSelect ? (
          <Inline alignX="end">
            <Button
              variant={selected ? 'primary' : 'ghost'}
              onClick={onPinSelect}
              aria-label={`${pinActionLabel ?? 'Pin comment'} ${label}`}
            >
              {pinActionLabel ?? 'Pin comment'}
            </Button>
          </Inline>
        ) : null}
      </Stack>
    </Box>
  );
}
