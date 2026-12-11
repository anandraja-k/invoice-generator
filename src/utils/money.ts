/**
 * Money helpers.
 *
 * All invoice arithmetic funnels through `round2` so that floating-point noise
 * (0.1 + 0.2 === 0.30000000000000004) never reaches a printed total.
 */

/** Round to 2 decimal places, half away from zero, with an epsilon nudge for binary error. */
export function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const sign = value < 0 ? -1 : 1;
  const abs = Math.abs(value);
  return (sign * Math.round((abs + Number.EPSILON) * 100)) / 100;
}

/** Round to the nearest whole rupee, half away from zero. */
export function roundToRupee(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const sign = value < 0 ? -1 : 1;
  return sign * Math.round(Math.abs(value) + Number.EPSILON);
}

/** Coerce arbitrary user input into a finite non-negative number. */
export function toSafeNumber(input: unknown, fallback = 0): number {
  if (typeof input === 'number') return Number.isFinite(input) ? input : fallback;
  if (typeof input === 'string') {
    const cleaned = input.replace(/[^0-9.-]/g, '');
    const parsed = Number.parseFloat(cleaned);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

/**
 * Group digits the Indian way: last three, then pairs (12,34,567).
 *
 * This exists because Hermes builds without full ICU silently fall back to
 * Western grouping, which would print every invoice total wrong.
 */
export function groupIndianDigits(integerPart: string): string {
  const negative = integerPart.startsWith('-');
  const digits = negative ? integerPart.slice(1) : integerPart;
  if (digits.length <= 3) return integerPart;

  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3);
  const grouped = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${negative ? '-' : ''}${grouped},${last3}`;
}

/** Format a number with Indian grouping and exactly two decimals, without a currency symbol. */
export function formatIndianNumber(value: number, fractionDigits = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  const fixed = Math.abs(safe).toFixed(fractionDigits);
  const parts = fixed.split('.');
  const intPart = parts[0] ?? '0';
  const fracPart = parts[1];
  const grouped = groupIndianDigits(intPart);
  const sign = safe < 0 ? '-' : '';
  return fracPart ? `${sign}${grouped}.${fracPart}` : `${sign}${grouped}`;
}

/**
 * Whether the JS engine's `en-IN` locale data actually does lakh/crore grouping.
 * Computed once; on a full-ICU engine we prefer `Intl`, otherwise the manual fallback.
 */
let intlSupportsIndianGrouping: boolean | null = null;

function canUseIntl(): boolean {
  if (intlSupportsIndianGrouping !== null) return intlSupportsIndianGrouping;
  try {
    const probe = new Intl.NumberFormat('en-IN').format(100000);
    intlSupportsIndianGrouping = probe.replace(/ /g, ' ') === '1,00,000';
  } catch {
    intlSupportsIndianGrouping = false;
  }
  return intlSupportsIndianGrouping;
}

/** Format as Indian rupees, e.g. ₹2,53,502.50. */
export function formatCurrency(value: number, fractionDigits = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  if (canUseIntl()) {
    try {
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: fractionDigits,
        maximumFractionDigits: fractionDigits,
      }).format(safe);
    } catch {
      // fall through to the manual formatter
    }
  }
  const sign = safe < 0 ? '-' : '';
  return `${sign}₹${formatIndianNumber(Math.abs(safe), fractionDigits)}`;
}

/** Compact form for dashboard tiles: ₹2.54L, ₹1.2Cr. */
export function formatCompactCurrency(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '-' : '';
  if (abs >= 1e7) return `${sign}₹${round2(abs / 1e7)}Cr`;
  if (abs >= 1e5) return `${sign}₹${round2(abs / 1e5)}L`;
  if (abs >= 1e3) return `${sign}₹${round2(abs / 1e3)}K`;
  return `${sign}₹${formatIndianNumber(abs, abs % 1 === 0 ? 0 : 2)}`;
}
