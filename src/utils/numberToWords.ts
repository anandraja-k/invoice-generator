/**
 * Indian-system number-to-words, used for the "Amount in Words" line on invoices.
 *
 * Groups as crore / lakh / thousand / hundred rather than the Western
 * million / billion, so 2,99,133 reads "Two Lakh Ninety Nine Thousand One Hundred Thirty Three".
 */

import { round2 } from '@/utils/money';

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigits(n: number): string {
  if (n < 20) return ONES[n] ?? '';
  const tens = TENS[Math.floor(n / 10)] ?? '';
  const ones = n % 10 ? ` ${ONES[n % 10]}` : '';
  return `${tens}${ones}`;
}

function threeDigits(n: number): string {
  if (n <= 99) return twoDigits(n);
  const hundreds = `${ONES[Math.floor(n / 100)]} Hundred`;
  const rest = n % 100 ? ` ${twoDigits(n % 100)}` : '';
  return `${hundreds}${rest}`;
}

/** Convert a non-negative integer to Indian-system words. Returns "Zero" for 0. */
export function integerToWords(value: number): string {
  const n = Math.floor(Math.abs(value));
  if (!Number.isFinite(n) || n === 0) return 'Zero';

  const parts: string[] = [];
  let remaining = n;

  const crore = Math.floor(remaining / 1e7);
  remaining %= 1e7;
  const lakh = Math.floor(remaining / 1e5);
  remaining %= 1e5;
  const thousand = Math.floor(remaining / 1000);
  remaining %= 1000;

  if (crore) parts.push(`${threeDigits(crore)} Crore`);
  if (lakh) parts.push(`${threeDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${threeDigits(thousand)} Thousand`);
  if (remaining) parts.push(threeDigits(remaining));

  return parts.join(' ');
}

/**
 * Render a rupee amount as words, including paise when present.
 *
 * `numberToWords(299133)` -> "Rupees Two Lakh Ninety Nine Thousand One Hundred Thirty Three Only"
 *
 * The amount is passed through the same `round2` the rest of the app uses before it
 * is split into rupees and paise. Splitting the raw value instead would let binary
 * floating-point error print words that contradict the figure beside them: 10.555
 * subtracts to 55.4999... paise, which would read "Fifty Five Paise" under a total
 * printed as Rs 10.56.
 */
export function numberToWords(value: number): string {
  const safe = round2(Number.isFinite(value) ? value : 0);
  const negative = safe < 0;
  const abs = Math.abs(safe);

  const rupees = Math.floor(abs);
  const paise = Math.round((abs - rupees) * 100);

  // Rounding paise can still carry into the rupee part (10.999 -> 11 rupees, 0 paise).
  const carriedRupees = paise === 100 ? rupees + 1 : rupees;
  const finalPaise = paise === 100 ? 0 : paise;

  const head = `Rupees ${integerToWords(carriedRupees)}`;
  const tail = finalPaise > 0 ? ` and ${integerToWords(finalPaise)} Paise` : '';
  const prefix = negative ? 'Minus ' : '';

  return `${prefix}${head}${tail} Only`;
}
