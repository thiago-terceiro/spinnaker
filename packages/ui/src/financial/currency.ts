export type SupportedCurrency = 'EUR' | 'GBP' | 'USD' | 'CHF';

declare const CURRENCY_BRAND: unique symbol;
declare const BASIS_POINTS_BRAND: unique symbol;

export interface CurrencyAmount {
  readonly [CURRENCY_BRAND]: true;
  readonly amountMinor: number;
  readonly currency: SupportedCurrency;
}

export interface BasisPoints {
  readonly [BASIS_POINTS_BRAND]: true;
  readonly bps: number;
}

const CURRENCY_DECIMALS: Record<SupportedCurrency, number> = {
  EUR: 2,
  GBP: 2,
  USD: 2,
  CHF: 2,
};

/**
 * Constructs a branded CurrencyAmount from an exact minor-unit integer (e.g. 12999 -> €129.99).
 * Rejects floating-point or non-finite values to prevent precision bugs.
 */
export function currencyAmount(
  amountMinor: number,
  currency: SupportedCurrency = 'EUR',
): CurrencyAmount {
  if (!Number.isSafeInteger(amountMinor)) {
    throw new RangeError(
      `CurrencyAmount requires an integer in minor units (cents/pence). Received: ${String(amountMinor)}`,
    );
  }
  return {
    amountMinor,
    currency,
  } as CurrencyAmount;
}

/**
 * Constructs a branded BasisPoints value from an integer (e.g. 425 -> +4.25%).
 */
export function basisPoints(bps: number): BasisPoints {
  if (!Number.isSafeInteger(bps)) {
    throw new RangeError(`BasisPoints requires an integer. Received: ${String(bps)}`);
  }
  return {
    bps,
  } as BasisPoints;
}

export function isCurrencyAmount(value: unknown): value is CurrencyAmount {
  return (
    typeof value === 'object' &&
    value !== null &&
    'amountMinor' in value &&
    'currency' in value &&
    typeof (value as { amountMinor: unknown }).amountMinor === 'number' &&
    Number.isSafeInteger((value as { amountMinor: number }).amountMinor)
  );
}

export function isBasisPoints(value: unknown): value is BasisPoints {
  return (
    typeof value === 'object' &&
    value !== null &&
    'bps' in value &&
    !('amountMinor' in value) &&
    typeof (value as { bps: unknown }).bps === 'number' &&
    Number.isSafeInteger((value as { bps: number }).bps)
  );
}

export function formatCurrency(amount: CurrencyAmount, locale = 'en-IE'): string {
  const decimals = CURRENCY_DECIMALS[amount.currency];
  const major = amount.amountMinor / 10 ** decimals;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: amount.currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(major);
}

export function formatBasisPoints(
  value: BasisPoints,
  locale = 'en-IE',
  mode: 'percent' | 'bps' = 'percent',
  signed = true,
): string {
  if (mode === 'bps') {
    const sign = signed && value.bps > 0 ? '+' : '';
    return `${sign}${value.bps} bps`;
  }
  const ratio = value.bps / 10000;
  const formatted = new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    signDisplay: signed ? 'exceptZero' : 'auto',
  }).format(ratio);
  return formatted;
}
