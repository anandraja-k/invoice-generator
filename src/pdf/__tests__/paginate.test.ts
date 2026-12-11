import { capacityForTemplate, paginateItems, type PageCapacity } from '@/pdf/paginate';
import { escapeHtml, escapeMultiline } from '@/pdf/helpers';
import type { InvoiceItem } from '@/types/models';

function items(count: number): InvoiceItem[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `item_${index}`,
    name: `Item ${index + 1}`,
    quantity: 1,
    rate: 1,
    calculationType: 'quantity' as const,
    amount: 1,
  }));
}

const capacity: PageCapacity = { firstPageRows: 10, laterPageRows: 20, totalsBlockRows: 4 };

describe('paginateItems', () => {
  it('always produces at least one page, even with no items', () => {
    const pages = paginateItems([], capacity);
    expect(pages).toHaveLength(1);
    expect(pages[0]?.items).toHaveLength(0);
    expect(pages[0]?.showTotals).toBe(true);
    expect(pages[0]?.isFirst).toBe(true);
    expect(pages[0]?.isLast).toBe(true);
  });

  it('keeps a short invoice on a single page with its totals', () => {
    const pages = paginateItems(items(4), capacity);
    expect(pages).toHaveLength(1);
    expect(pages[0]?.items).toHaveLength(4);
    expect(pages[0]?.showTotals).toBe(true);
  });

  it('fills exactly up to the point where the totals still fit', () => {
    // 6 rows + a 4-row totals block is exactly the 10-row first page.
    const pages = paginateItems(items(6), capacity);
    expect(pages).toHaveLength(1);
    expect(pages[0]?.showTotals).toBe(true);
  });

  it('moves the totals to a fresh page when they would not fit under the last rows', () => {
    // 7 rows + 4 totals rows exceeds the 10-row page, so the totals get their own page.
    const pages = paginateItems(items(7), capacity);
    expect(pages).toHaveLength(2);
    expect(pages[0]?.items).toHaveLength(7);
    expect(pages[0]?.showTotals).toBe(false);
    expect(pages[1]?.items).toHaveLength(0);
    expect(pages[1]?.showTotals).toBe(true);
  });

  it('overflows onto continuation pages, which hold more rows', () => {
    const pages = paginateItems(items(40), capacity);
    expect(pages[0]?.items).toHaveLength(10);
    expect(pages[1]?.items).toHaveLength(20);
    expect(pages[2]?.items).toHaveLength(10);
    expect(pages[2]?.showTotals).toBe(true);
  });

  it('spreads a long invoice across three or more pages', () => {
    const pages = paginateItems(items(100), capacity);
    expect(pages.length).toBeGreaterThanOrEqual(5);
    const total = pages.reduce((sum, page) => sum + page.items.length, 0);
    expect(total).toBe(100);
  });

  it('numbers items continuously across pages', () => {
    const pages = paginateItems(items(40), capacity);
    expect(pages[0]?.startSerial).toBe(1);
    expect(pages[1]?.startSerial).toBe(11);
    expect(pages[2]?.startSerial).toBe(31);
  });

  it('marks exactly one first page and one last page', () => {
    const pages = paginateItems(items(40), capacity);
    expect(pages.filter((p) => p.isFirst)).toHaveLength(1);
    expect(pages.filter((p) => p.isLast)).toHaveLength(1);
    expect(pages.filter((p) => p.showTotals)).toHaveLength(1);
  });

  it('never loses an item', () => {
    for (const count of [1, 9, 10, 11, 21, 31, 55]) {
      const pages = paginateItems(items(count), capacity);
      const flattened = pages.flatMap((page) => page.items.map((i) => i.id));
      expect(flattened).toHaveLength(count);
      expect(new Set(flattened).size).toBe(count);
    }
  });

  it('tolerates nonsensical capacities instead of looping forever', () => {
    const pages = paginateItems(items(5), { firstPageRows: 0, laterPageRows: -3, totalsBlockRows: 0 });
    expect(pages.length).toBeGreaterThan(0);
    expect(pages.reduce((sum, page) => sum + page.items.length, 0)).toBe(5);
  });
});

describe('capacityForTemplate', () => {
  it('returns a capacity for each known template', () => {
    expect(capacityForTemplate('classic').firstPageRows).toBeGreaterThan(0);
    expect(capacityForTemplate('modern').firstPageRows).toBeGreaterThan(0);
    expect(capacityForTemplate('compact').firstPageRows).toBeGreaterThan(0);
  });

  it('falls back to classic for an unknown template', () => {
    expect(capacityForTemplate('nope')).toEqual(capacityForTemplate('classic'));
  });
});

describe('escapeHtml', () => {
  it('escapes the characters that would break the invoice markup', () => {
    expect(escapeHtml('Tools & Sons')).toBe('Tools &amp; Sons');
    expect(escapeHtml('<script>')).toBe('&lt;script&gt;');
    expect(escapeHtml("3'x2' Sheets")).toBe('3&#39;x2&#39; Sheets');
  });

  it('renders empty for null and undefined', () => {
    expect(escapeHtml(null)).toBe('');
    expect(escapeHtml(undefined)).toBe('');
  });

  it('turns newlines into line breaks in multiline mode', () => {
    expect(escapeMultiline('No.525\nMela Street')).toBe('No.525<br/>Mela Street');
  });
});
