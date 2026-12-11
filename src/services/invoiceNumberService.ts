/**
 * Invoice number generation.
 *
 * The next sequence number is derived from the invoices actually stored rather than
 * from a saved counter. That way deleting the most recent invoice can never mint a
 * duplicate number for the next one, which would be a compliance problem.
 */

import type { Invoice, InvoiceSettings } from '@/types/models';

/**
 * Pull the numeric tail out of an invoice number that matches the given prefix.
 *
 * An empty prefix matches a bare number, so a bill book numbered plainly ("19")
 * continues correctly.
 */
export function parseInvoiceSequence(invoiceNumber: string, prefix: string): number | null {
  if (!invoiceNumber) return null;
  const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const separator = escapedPrefix ? '[-/\\s]?' : '';
  const pattern = new RegExp(`^${escapedPrefix}${separator}(\\d+)$`, 'i');
  const match = pattern.exec(invoiceNumber.trim());
  if (!match) return null;
  const value = Number.parseInt(match[1] ?? '', 10);
  return Number.isFinite(value) ? value : null;
}

/** The highest sequence number already used under this prefix, or 0 when there are none. */
export function highestSequence(invoices: Invoice[], prefix: string): number {
  return invoices.reduce((max, invoice) => {
    const seq = parseInvoiceSequence(invoice.invoiceNumber, prefix);
    return seq !== null && seq > max ? seq : max;
  }, 0);
}

/** The sequence number the next invoice should use. */
export function nextSequence(settings: InvoiceSettings, invoices: Invoice[]): number {
  const highest = highestSequence(invoices, settings.invoicePrefix);
  const starting = Math.max(1, Math.floor(settings.startingNumber || 1));
  return Math.max(starting, highest + 1);
}

/** Format a sequence number using the configured prefix and zero padding. */
export function formatInvoiceNumber(sequence: number, settings: InvoiceSettings): string {
  const padding = Math.max(1, Math.min(10, Math.floor(settings.numberPadding || 1)));
  const digits = String(sequence).padStart(padding, '0');
  const prefix = settings.invoicePrefix?.trim() ?? '';
  // Without a prefix the number stands alone, so there is no separator to add.
  return prefix ? `${prefix}-${digits}` : digits;
}

/**
 * Produce the next invoice number, e.g. "INV-0001".
 *
 * If the generated number somehow collides with an existing one (a hand-edited
 * number, say), the sequence advances until it is free.
 */
export function generateInvoiceNumber(
  settings: InvoiceSettings,
  invoices: Invoice[],
  excludeInvoiceId?: string,
): string {
  const pool = excludeInvoiceId
    ? invoices.filter((invoice) => invoice.id !== excludeInvoiceId)
    : invoices;

  const used = new Set(pool.map((invoice) => invoice.invoiceNumber.trim().toLowerCase()));

  let sequence = nextSequence(settings, pool);
  let candidate = formatInvoiceNumber(sequence, settings);
  while (used.has(candidate.trim().toLowerCase())) {
    sequence += 1;
    candidate = formatInvoiceNumber(sequence, settings);
  }
  return candidate;
}

/** True when the number is unused by any other invoice. */
export function isInvoiceNumberAvailable(
  invoiceNumber: string,
  invoices: Invoice[],
  excludeInvoiceId?: string,
): boolean {
  const needle = invoiceNumber.trim().toLowerCase();
  if (!needle) return false;
  return !invoices.some(
    (invoice) =>
      invoice.id !== excludeInvoiceId &&
      invoice.invoiceNumber.trim().toLowerCase() === needle,
  );
}
