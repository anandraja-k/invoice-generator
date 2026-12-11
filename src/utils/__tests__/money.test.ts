import {
  formatCompactCurrency,
  formatCurrency,
  formatIndianNumber,
  groupIndianDigits,
  round2,
  roundToRupee,
  toSafeNumber,
} from '@/utils/money';

describe('round2', () => {
  it('clears binary floating point noise', () => {
    expect(round2(0.1 + 0.2)).toBe(0.3);
    expect(round2(1.005)).toBe(1.01);
  });

  it('rounds half away from zero on both signs', () => {
    expect(round2(2.345)).toBe(2.35);
    expect(round2(-2.345)).toBe(-2.35);
  });

  it('returns zero for non-finite input', () => {
    expect(round2(Number.NaN)).toBe(0);
    expect(round2(Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe('roundToRupee', () => {
  it('rounds at the half-rupee boundary', () => {
    expect(roundToRupee(100.49)).toBe(100);
    expect(roundToRupee(100.5)).toBe(101);
    expect(roundToRupee(-100.5)).toBe(-101);
  });
});

describe('toSafeNumber', () => {
  it('passes finite numbers through', () => {
    expect(toSafeNumber(42)).toBe(42);
  });

  it('parses numeric strings and strips stray characters', () => {
    expect(toSafeNumber('1,234.50')).toBe(1234.5);
    expect(toSafeNumber('₹99')).toBe(99);
  });

  it('falls back for junk input', () => {
    expect(toSafeNumber('abc')).toBe(0);
    expect(toSafeNumber(undefined, 7)).toBe(7);
    expect(toSafeNumber(Number.NaN)).toBe(0);
  });
});

describe('groupIndianDigits', () => {
  it('leaves short numbers alone', () => {
    expect(groupIndianDigits('9')).toBe('9');
    expect(groupIndianDigits('999')).toBe('999');
  });

  it('groups the last three then in pairs', () => {
    expect(groupIndianDigits('1000')).toBe('1,000');
    expect(groupIndianDigits('100000')).toBe('1,00,000');
    expect(groupIndianDigits('253502')).toBe('2,53,502');
    expect(groupIndianDigits('12345678')).toBe('1,23,45,678');
  });

  it('preserves a leading minus sign', () => {
    expect(groupIndianDigits('-253502')).toBe('-2,53,502');
  });
});

describe('formatIndianNumber', () => {
  it('always shows two decimals by default', () => {
    expect(formatIndianNumber(253502.5)).toBe('2,53,502.50');
    expect(formatIndianNumber(1000)).toBe('1,000.00');
  });

  it('honours a zero fraction-digit request', () => {
    expect(formatIndianNumber(299133, 0)).toBe('2,99,133');
  });
});

describe('formatCurrency', () => {
  it('uses Indian digit grouping', () => {
    // Normalise any non-breaking space some ICU builds insert after the symbol.
    const formatted = formatCurrency(253502.5).replace(/ /g, ' ');
    expect(formatted).toContain('2,53,502.50');
    expect(formatted).toContain('₹');
  });

  it('formats zero and negatives without crashing', () => {
    expect(formatCurrency(0)).toContain('0.00');
    expect(formatCurrency(-99.5)).toContain('99.50');
  });

  it('never emits NaN for junk input', () => {
    expect(formatCurrency(Number.NaN)).not.toContain('NaN');
  });
});

describe('formatCompactCurrency', () => {
  it('abbreviates thousands, lakhs and crores', () => {
    expect(formatCompactCurrency(299133)).toBe('₹2.99L');
    expect(formatCompactCurrency(12000)).toBe('₹12K');
    expect(formatCompactCurrency(25000000)).toBe('₹2.5Cr');
  });

  it('leaves small amounts unabbreviated', () => {
    expect(formatCompactCurrency(750)).toBe('₹750');
  });
});
