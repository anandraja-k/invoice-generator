import {
  addDays,
  daysBetween,
  formatDisplayDate,
  formatShortDate,
  isInCurrentMonth,
  parseISODate,
  toISODate,
  todayISO,
} from '@/utils/date';

describe('daysBetween', () => {
  it('counts both endpoints, matching how the paper bills are written', () => {
    // The sample invoice bills 16.10.24 to 15.11.24 as 31 days.
    expect(daysBetween('2024-10-16', '2024-11-15')).toBe(31);
  });

  it('counts a single day as one', () => {
    expect(daysBetween('2024-11-15', '2024-11-15')).toBe(1);
  });

  it('handles a leap February', () => {
    expect(daysBetween('2024-02-01', '2024-02-29')).toBe(29);
  });

  it('returns zero when the range is inverted or incomplete', () => {
    expect(daysBetween('2024-11-15', '2024-10-16')).toBe(0);
    expect(daysBetween(undefined, '2024-10-16')).toBe(0);
    expect(daysBetween('2024-10-16', null)).toBe(0);
  });
});

describe('parseISODate', () => {
  it('parses a date-only string into local time', () => {
    const date = parseISODate('2024-11-15');
    expect(date?.getFullYear()).toBe(2024);
    expect(date?.getMonth()).toBe(10);
    expect(date?.getDate()).toBe(15);
  });

  it('returns null for empty or unparseable values', () => {
    expect(parseISODate(undefined)).toBeNull();
    expect(parseISODate('')).toBeNull();
    expect(parseISODate('not-a-date')).toBeNull();
  });
});

describe('formatting', () => {
  it('renders the on-screen format', () => {
    expect(formatDisplayDate('2024-11-15')).toBe('15 Nov 2024');
  });

  it('renders the compact format printed inside the invoice table', () => {
    // The bill book writes dates with slashes: "12/08/26".
    expect(formatShortDate('2026-08-12')).toBe('12/08/26');
    expect(formatShortDate('2026-06-27')).toBe('27/06/26');
  });

  it('degrades gracefully for missing dates', () => {
    expect(formatDisplayDate(undefined)).toBe('—');
    expect(formatShortDate(undefined)).toBe('');
  });
});

describe('toISODate / todayISO / addDays', () => {
  it('round-trips a date', () => {
    expect(toISODate(new Date(2024, 10, 15))).toBe('2024-11-15');
  });

  it('produces a well-formed value for today', () => {
    expect(todayISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('adds days across a month boundary', () => {
    expect(addDays('2024-10-16', 30)).toBe('2024-11-15');
    expect(addDays('2024-12-31', 1)).toBe('2025-01-01');
  });
});

describe('isInCurrentMonth', () => {
  it('recognises today', () => {
    expect(isInCurrentMonth(todayISO())).toBe(true);
  });

  it('rejects a long-past date and missing input', () => {
    expect(isInCurrentMonth('1999-01-01')).toBe(false);
    expect(isInCurrentMonth(undefined)).toBe(false);
  });
});
