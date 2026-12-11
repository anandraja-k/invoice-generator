import { integerToWords, numberToWords } from '@/utils/numberToWords';
import { formatCurrency, round2 } from '@/utils/money';

describe('integerToWords', () => {
  it('handles zero', () => {
    expect(integerToWords(0)).toBe('Zero');
  });

  it('handles single digits and teens', () => {
    expect(integerToWords(1)).toBe('One');
    expect(integerToWords(9)).toBe('Nine');
    expect(integerToWords(10)).toBe('Ten');
    expect(integerToWords(13)).toBe('Thirteen');
    expect(integerToWords(19)).toBe('Nineteen');
  });

  it('handles tens and compound tens', () => {
    expect(integerToWords(20)).toBe('Twenty');
    expect(integerToWords(45)).toBe('Forty Five');
    expect(integerToWords(99)).toBe('Ninety Nine');
  });

  it('handles hundreds', () => {
    expect(integerToWords(100)).toBe('One Hundred');
    expect(integerToWords(105)).toBe('One Hundred Five');
    expect(integerToWords(999)).toBe('Nine Hundred Ninety Nine');
  });

  it('groups by thousand, lakh and crore rather than million', () => {
    expect(integerToWords(1000)).toBe('One Thousand');
    expect(integerToWords(100000)).toBe('One Lakh');
    expect(integerToWords(1234567)).toBe('Twelve Lakh Thirty Four Thousand Five Hundred Sixty Seven');
    expect(integerToWords(10000000)).toBe('One Crore');
    expect(integerToWords(100000000)).toBe('Ten Crore');
    expect(integerToWords(999999999)).toBe(
      'Ninety Nine Crore Ninety Nine Lakh Ninety Nine Thousand Nine Hundred Ninety Nine',
    );
  });

  it('is unfazed by non-finite input', () => {
    expect(integerToWords(Number.NaN)).toBe('Zero');
  });
});

describe('numberToWords', () => {
  it('renders the sample invoice total', () => {
    expect(numberToWords(299133)).toBe(
      'Rupees Two Lakh Ninety Nine Thousand One Hundred Thirty Three Only',
    );
  });

  it('renders zero', () => {
    expect(numberToWords(0)).toBe('Rupees Zero Only');
  });

  it('includes paise when the amount is fractional', () => {
    expect(numberToWords(1250.5)).toBe('Rupees One Thousand Two Hundred Fifty and Fifty Paise Only');
  });

  it('rounds paise to the nearest whole paisa', () => {
    expect(numberToWords(10.555)).toBe('Rupees Ten and Fifty Six Paise Only');
  });

  it('carries a paise rounding into the rupee part', () => {
    expect(numberToWords(10.999)).toBe('Rupees Eleven Only');
  });

  it('marks negative amounts', () => {
    expect(numberToWords(-500)).toBe('Minus Rupees Five Hundred Only');
  });

  it('never contradicts the figure printed beside it', () => {
    // The words and the rupee figure are produced by different code paths but must
    // always agree, including at the awkward binary-rounding boundaries.
    for (const value of [10.555, 10.565, 0.005, 1250.5, 99.994, 99.995, 299132.96]) {
      const rounded = round2(value);
      const paiseFromFigure = Math.round((rounded - Math.floor(rounded)) * 100);
      const words = numberToWords(value);
      expect(formatCurrency(value)).toContain(rounded.toFixed(2).split('.')[1]!);
      if (paiseFromFigure === 0) {
        expect(words).not.toContain('Paise');
      } else {
        expect(words).toContain('Paise');
      }
    }
  });
});
