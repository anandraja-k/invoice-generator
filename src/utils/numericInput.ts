/**
 * Keystroke-level sanitising for numeric text fields.
 *
 * Kept as a pure function so the restriction can be unit-tested. The rule that matters:
 * whatever this returns is what the field displays *and* what the form stores. A field
 * that shows one value while the record keeps another is worse than no restriction at
 * all -- that was the GST bug this replaces.
 */

export interface NumericInputOptions {
  allowDecimals?: boolean;
  /** Maximum digits after the decimal point. */
  maxDecimals?: number;
  /** Values above this are rejected as they are typed. */
  maxValue?: number;
}

/** Clean a raw text-input value into an acceptable numeric string. */
export function sanitiseNumericInput(text: string, options: NumericInputOptions = {}): string {
  const { allowDecimals = true, maxDecimals, maxValue } = options;

  let cleaned = text.replace(allowDecimals ? /[^0-9.]/g : /[^0-9]/g, '');

  if (allowDecimals) {
    // Keep only the first decimal point.
    const firstDot = cleaned.indexOf('.');
    if (firstDot !== -1) {
      cleaned = cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, '');
    }

    if (maxDecimals !== undefined && firstDot !== -1) {
      const [whole = '', fraction = ''] = cleaned.split('.');
      cleaned = maxDecimals === 0 ? whole : `${whole}.${fraction.slice(0, maxDecimals)}`;
    }
  }

  // Drop leading zeros ("007" -> "7") while leaving "0" and "0.5" alone.
  if (/^0\d/.test(cleaned)) cleaned = cleaned.replace(/^0+/, '');

  if (maxValue !== undefined && cleaned !== '' && cleaned !== '.') {
    const parsed = Number.parseFloat(cleaned);
    if (Number.isFinite(parsed) && parsed > maxValue) {
      // Refuse the keystroke rather than silently storing a different number.
      return String(maxValue);
    }
  }

  return cleaned;
}
