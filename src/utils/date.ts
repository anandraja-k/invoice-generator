/**
 * Date helpers.
 *
 * Invoices deal in calendar days, never instants, so everything here works on
 * date-only values. Times are pinned to local midday when parsing so that a DST
 * shift can never move a date across a day boundary.
 */

const MS_PER_DAY = 86_400_000;

/** Format a Date as an ISO date-only string (yyyy-mm-dd) in local time. */
export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Today as an ISO date-only string. */
export function todayISO(): string {
  return toISODate(new Date());
}

/** Parse an ISO date-only string into a local Date at midday, or null if unparseable. */
export function parseISODate(value?: string | null): Date | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) {
    const fallback = new Date(value);
    return Number.isNaN(fallback.getTime()) ? null : fallback;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day, 12, 0, 0, 0);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Display format used on screen: "15 Nov 2024". */
export function formatDisplayDate(value?: string | null): string {
  const date = parseISODate(value);
  if (!date) return '—';
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  return `${String(date.getDate()).padStart(2, '0')} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

/**
 * Compact format used inside the printed invoice: "12/08/26".
 *
 * Slashes rather than dots, because that is how the bill book this app replaces
 * writes its dates.
 */
export function formatShortDate(value?: string | null): string {
  const date = parseISODate(value);
  if (!date) return '';
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = String(date.getFullYear()).slice(-2);
  return `${d}/${m}/${y}`;
}

/**
 * Inclusive day count between two dates.
 *
 * The rental bills this app replaces count both endpoints: 16.10.24 to 15.11.24
 * is billed as 31 days, not 30. Getting this wrong under-bills every line.
 */
export function daysBetween(fromISO?: string | null, toISO?: string | null): number {
  const from = parseISODate(fromISO);
  const to = parseISODate(toISO);
  if (!from || !to) return 0;
  const diff = Math.round((to.getTime() - from.getTime()) / MS_PER_DAY);
  return diff < 0 ? 0 : diff + 1;
}

/** Add days to an ISO date string, returning a new ISO date string. */
export function addDays(isoDate: string, days: number): string {
  const date = parseISODate(isoDate);
  if (!date) return isoDate;
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

/** True when the ISO date falls in the current calendar month. */
export function isInCurrentMonth(isoDate?: string | null): boolean {
  const date = parseISODate(isoDate);
  if (!date) return false;
  const now = new Date();
  return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
}
