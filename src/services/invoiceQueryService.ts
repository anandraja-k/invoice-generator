/**
 * Searching, filtering and summarising invoices.
 *
 * Pure functions over an in-memory list: the whole dataset is device-local and small
 * enough that filtering in JS is instant, and keeping it pure makes it testable.
 */

import type { Invoice, InvoiceStatus } from '@/types/models';
import { addDays, isInCurrentMonth, parseISODate, todayISO } from '@/utils/date';
import { round2 } from '@/utils/money';

export interface InvoiceFilters {
  query?: string;
  statuses?: InvoiceStatus[];
  customerId?: string;
  /** Inclusive ISO date bounds. */
  fromDate?: string;
  toDate?: string;
  minAmount?: number;
  maxAmount?: number;
}

/**
 * Search by invoice number, customer name, phone or GSTIN.
 *
 * The customer snapshot is searched rather than the live customer record, so a
 * historical invoice stays findable under the name it was actually raised against.
 */
export function searchInvoices(invoices: Invoice[], query: string): Invoice[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return invoices;
  return invoices.filter((invoice) =>
    [
      invoice.invoiceNumber,
      invoice.customerSnapshot?.name,
      invoice.customerSnapshot?.phone,
      invoice.customerSnapshot?.gstin,
      invoice.placeOfSupply,
    ]
      .filter(Boolean)
      .some((field) => String(field).toLowerCase().includes(needle)),
  );
}

/** Apply the full filter set. Omitted filters are simply not applied. */
export function filterInvoices(invoices: Invoice[], filters: InvoiceFilters): Invoice[] {
  let result = invoices;

  if (filters.query) result = searchInvoices(result, filters.query);

  if (filters.statuses?.length) {
    const allowed = new Set(filters.statuses);
    result = result.filter((invoice) => allowed.has(invoice.status));
  }

  if (filters.customerId) {
    result = result.filter((invoice) => invoice.customerId === filters.customerId);
  }

  if (filters.fromDate) {
    result = result.filter((invoice) => invoice.invoiceDate >= filters.fromDate!);
  }

  if (filters.toDate) {
    result = result.filter((invoice) => invoice.invoiceDate <= filters.toDate!);
  }

  if (typeof filters.minAmount === 'number') {
    result = result.filter((invoice) => invoice.grandTotal >= filters.minAmount!);
  }

  if (typeof filters.maxAmount === 'number') {
    result = result.filter((invoice) => invoice.grandTotal <= filters.maxAmount!);
  }

  return result;
}

/** Newest invoice date first, falling back to creation time for same-day invoices. */
export function sortInvoicesByDateDesc(invoices: Invoice[]): Invoice[] {
  return [...invoices].sort((a, b) => {
    const dateDiff =
      (parseISODate(b.invoiceDate)?.getTime() ?? 0) - (parseISODate(a.invoiceDate)?.getTime() ?? 0);
    if (dateDiff !== 0) return dateDiff;
    return (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0);
  });
}

export interface DashboardStats {
  totalInvoices: number;
  thisMonthInvoices: number;
  totalSales: number;
  paidAmount: number;
  pendingAmount: number;
  draftCount: number;
}

/**
 * Dashboard figures.
 *
 * Cancelled invoices are excluded from every money figure: they were never a sale.
 * Drafts are counted as documents but not as sales, since they have not been issued.
 */
export function calculateDashboardStats(invoices: Invoice[]): DashboardStats {
  let totalSales = 0;
  let paidAmount = 0;
  let pendingAmount = 0;
  let thisMonthInvoices = 0;
  let draftCount = 0;

  for (const invoice of invoices) {
    if (isInCurrentMonth(invoice.invoiceDate)) thisMonthInvoices += 1;
    if (invoice.status === 'DRAFT') draftCount += 1;
    if (invoice.status === 'CANCELLED' || invoice.status === 'DRAFT') continue;

    totalSales = round2(totalSales + invoice.grandTotal);
    if (invoice.status === 'PAID') {
      paidAmount = round2(paidAmount + invoice.grandTotal);
    } else {
      pendingAmount = round2(pendingAmount + invoice.grandTotal);
    }
  }

  return {
    totalInvoices: invoices.length,
    thisMonthInvoices,
    totalSales,
    paidAmount,
    pendingAmount,
    draftCount,
  };
}


export interface SuggestedPeriod {
  periodFrom: string;
  periodTo: string;
}

/**
 * Propose the hire period for a customer's next invoice.
 *
 * Hire is continuous: material goes out once and is billed period after period until
 * it comes back. So the next invoice starts the day after the last one ended, and runs
 * to today. The previous end is the latest hire-line To date on the customer's
 * earlier invoices. With no history to go on it simply offers today for both, which the
 * operator then adjusts.
 *
 * Cancelled invoices are ignored -- a voided bill never covered any days.
 */
export function suggestNextPeriod(
  invoices: Invoice[],
  customerId: string,
  today: string = todayISO(),
): SuggestedPeriod {
  const previousEnd = invoices
    .filter((invoice) => invoice.customerId === customerId && invoice.status !== 'CANCELLED')
    .flatMap((invoice) => {
      const lineEnds = (invoice.items ?? [])
        .filter((item) => item.calculationType === 'daily' && Boolean(item.toDate))
        .map((item) => item.toDate!);
      // Older invoices stored one period for the whole bill.
      return lineEnds.length > 0 ? lineEnds : invoice.periodTo ? [invoice.periodTo] : [];
    })
    .sort()
    .pop();

  if (!previousEnd) return { periodFrom: today, periodTo: today };

  const nextStart = addDays(previousEnd, 1);
  // A late-entered invoice can leave the previous period ending in the future; never
  // propose a backwards range.
  return { periodFrom: nextStart, periodTo: nextStart > today ? nextStart : today };
}
