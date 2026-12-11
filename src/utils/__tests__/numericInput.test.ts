import { sanitiseNumericInput } from '@/utils/numericInput';

describe('sanitiseNumericInput', () => {
  it('strips anything that is not a digit or a decimal point', () => {
    expect(sanitiseNumericInput('1a2b3')).toBe('123');
    expect(sanitiseNumericInput('₹1,370')).toBe('1370');
    expect(sanitiseNumericInput('-5')).toBe('5');
  });

  it('keeps only the first decimal point', () => {
    expect(sanitiseNumericInput('1.2.3')).toBe('1.23');
    expect(sanitiseNumericInput('1..')).toBe('1.');
  });

  it('allows a trailing point so a half-typed decimal is not fought', () => {
    expect(sanitiseNumericInput('12.')).toBe('12.');
  });

  it('rejects decimals entirely when asked', () => {
    expect(sanitiseNumericInput('12.5', { allowDecimals: false })).toBe('125');
  });

  it('limits the number of decimal places', () => {
    expect(sanitiseNumericInput('1.239', { maxDecimals: 2 })).toBe('1.23');
    expect(sanitiseNumericInput('1.5', { maxDecimals: 0 })).toBe('1');
  });

  it('drops leading zeros without eating a lone zero', () => {
    expect(sanitiseNumericInput('007')).toBe('7');
    expect(sanitiseNumericInput('0')).toBe('0');
    expect(sanitiseNumericInput('0.5')).toBe('0.5');
  });

  describe('maxValue', () => {
    // This is the GST restriction that used to fail: the field showed 999 while the
    // invoice quietly used 100.
    it('clamps the displayed value rather than letting it diverge', () => {
      expect(sanitiseNumericInput('999', { maxValue: 100 })).toBe('100');
      expect(sanitiseNumericInput('101', { maxValue: 100 })).toBe('100');
    });

    it('allows values up to and including the maximum', () => {
      expect(sanitiseNumericInput('100', { maxValue: 100 })).toBe('100');
      expect(sanitiseNumericInput('18', { maxValue: 100 })).toBe('18');
      expect(sanitiseNumericInput('99.5', { maxValue: 100 })).toBe('99.5');
    });

    it('leaves an empty or half-typed value alone', () => {
      expect(sanitiseNumericInput('', { maxValue: 100 })).toBe('');
      expect(sanitiseNumericInput('.', { maxValue: 100 })).toBe('.');
    });

    it('holds at the maximum as further digits are typed', () => {
      // Typing "1", "12", "123" against a 100 cap should settle at 100, not 1230.
      let value = '';
      for (const key of ['1', '2', '3']) {
        value = sanitiseNumericInput(value + key, { maxValue: 100 });
      }
      expect(value).toBe('100');
    });
  });

  it('combines every rule for a GST percentage field', () => {
    const gst = (text: string) =>
      sanitiseNumericInput(text, { maxValue: 100, maxDecimals: 2 });
    expect(gst('18')).toBe('18');
    expect(gst('18.555')).toBe('18.55');
    expect(gst('999')).toBe('100');
    expect(gst('abc')).toBe('');
  });
});
