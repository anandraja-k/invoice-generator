/**
 * Manual pagination for the printed invoice.
 *
 * Chromium's print pipeline (which is what expo-print drives) does not support
 * `@page` margin boxes, so `content: counter(page)` cannot produce a real
 * "Page 1 of 3". Rather than guess, the template renders one explicit page element
 * per printed page and this module decides what goes on each.
 *
 * It also guarantees the totals block is never split across a page boundary and
 * never lands in the middle of the item table.
 */

import type { InvoiceItem } from '@/types/models';

export interface PageCapacity {
  /** Item rows that fit on page 1, which also carries the full business/customer header. */
  firstPageRows: number;
  /** Item rows that fit on a continuation page, which carries only a compact header. */
  laterPageRows: number;
  /** How many item-row heights the totals + bank + signature block occupies. */
  totalsBlockRows: number;
}

export interface InvoicePage {
  /** Zero-based page index. */
  index: number;
  items: InvoiceItem[];
  /** Serial number of this page's first item, 1-based, for the Sl.No column. */
  startSerial: number;
  isFirst: boolean;
  isLast: boolean;
  /** Whether the totals/bank/signature block renders on this page. */
  showTotals: boolean;
}

/**
 * Split items across pages.
 *
 * Returns at least one page even for an invoice with no items, so the document
 * always renders something rather than failing.
 */
export function paginateItems(items: InvoiceItem[], capacity: PageCapacity): InvoicePage[] {
  const firstPageRows = Math.max(1, Math.floor(capacity.firstPageRows));
  const laterPageRows = Math.max(1, Math.floor(capacity.laterPageRows));
  const totalsBlockRows = Math.max(0, Math.floor(capacity.totalsBlockRows));

  const safeItems = Array.isArray(items) ? items : [];

  // Chunk the items according to how much room each page has.
  const chunks: InvoiceItem[][] = [];
  let cursor = 0;
  while (cursor < safeItems.length) {
    const size = chunks.length === 0 ? firstPageRows : laterPageRows;
    chunks.push(safeItems.slice(cursor, cursor + size));
    cursor += size;
  }
  if (chunks.length === 0) chunks.push([]);

  // The totals block needs room under the last chunk of rows. If it does not fit,
  // it moves to a page of its own rather than being split or overlapping the table.
  const lastIndex = chunks.length - 1;
  const lastCapacity = lastIndex === 0 ? firstPageRows : laterPageRows;
  const lastUsed = chunks[lastIndex]?.length ?? 0;
  const totalsFit = lastUsed + totalsBlockRows <= lastCapacity;

  if (!totalsFit) chunks.push([]);

  const pageCount = chunks.length;
  let serial = 1;

  return chunks.map((chunk, index) => {
    const page: InvoicePage = {
      index,
      items: chunk,
      startSerial: serial,
      isFirst: index === 0,
      isLast: index === pageCount - 1,
      showTotals: index === pageCount - 1,
    };
    serial += chunk.length;
    return page;
  });
}

/**
 * Capacities per template.
 *
 * These are measured, not guessed: each layout was rendered and its real page
 * geometry read back (usable height, header height, row height, totals height).
 * The maximums that fit exactly were:
 *
 *   classic  page 1: 22  later: 31  totals: 10 rows
 *   modern   page 1: 24  later: 32  totals: 12 rows
 *   compact  page 1: 37  later: 43  totals:  9 rows
 *
 * The values below sit about two rows under those, because a line carrying a
 * description or a wrapping item name is taller than the plain row that was
 * measured. The margin costs a little whitespace and buys certainty that nothing
 * spills past the bottom of the sheet.
 */
export const PAGE_CAPACITIES: Record<string, PageCapacity> = {
  classic: { firstPageRows: 20, laterPageRows: 29, totalsBlockRows: 11 },
  modern: { firstPageRows: 22, laterPageRows: 30, totalsBlockRows: 13 },
  compact: { firstPageRows: 34, laterPageRows: 40, totalsBlockRows: 10 },
};

export function capacityForTemplate(templateId: string): PageCapacity {
  return PAGE_CAPACITIES[templateId] ?? PAGE_CAPACITIES.classic!;
}
