/**
 * The invoice calculation engine.
 *
 * This is the single source of truth for every rupee the app prints. No screen and
 * no PDF template performs arithmetic of its own; they all read the values produced
 * here. It is pure and imports nothing from React, Expo or storage so that it can be
 * exercised directly by unit tests.
 *
 * Totals compose like this:
 *
 *   subtotal      = sum of each line's GROSS amount (before that line's discount)
 *   discount      = sum of each line's discount, plus any invoice-level discount
 *   taxableAmount = subtotal - discount   (== sum of each line's NET amount)
 *   tax           = taxableAmount * gstRate, split CGST/SGST or applied whole as IGST
 *   roundOff      = nearest-rupee adjustment, when enabled
 *   grandTotal    = taxableAmount + tax + roundOff
 */

import type {
  GstType,
  Invoice,
  InvoiceItem,
  InvoiceTotals,
} from '@/types/models';
import { round2, roundToRupee, toSafeNumber } from '@/utils/money';
import { daysBetween } from '@/utils/date';

/** The gross (pre-discount) and net (post-discount) amount for a single line. */
export interface ItemAmount {
  gross: number;
  discount: number;
  amount: number;
}

/**
 * Derive a line's amount from its calculation mode.
 *
 * - `daily`    -> quantity x rate x days   (the rental model this app exists for)
 * - `quantity` -> quantity x rate
 * - `manual`   -> the operator's typed figure, used verbatim
 *
 * Negative quantities, rates and day counts are clamped to zero rather than
 * producing a negative line: an invoice line can be free, never worth less than nothing.
 */
export function calculateItemAmount(
  item: Pick<
    InvoiceItem,
    'calculationType' | 'quantity' | 'rate' | 'days' | 'manualAmount' | 'discount'
  >,
): ItemAmount {
  const quantity = Math.max(0, toSafeNumber(item.quantity));
  const rate = Math.max(0, toSafeNumber(item.rate));
  const days = Math.max(0, toSafeNumber(item.days, 0));
  const manual = Math.max(0, toSafeNumber(item.manualAmount, 0));

  let gross: number;
  switch (item.calculationType) {
    case 'daily':
      gross = round2(quantity * rate * days);
      break;
    case 'quantity':
      gross = round2(quantity * rate);
      break;
    case 'manual':
      gross = round2(manual);
      break;
    default:
      gross = 0;
  }

  // A discount can zero a line out but never invert it.
  const requested = Math.max(0, toSafeNumber(item.discount, 0));
  const discount = round2(Math.min(requested, gross));
  const amount = round2(gross - discount);

  return { gross, discount, amount };
}

/**
 * Rebuild a line item with its `amount` derived from its own fields.
 *
 * A `daily` line's day count always comes from its own hire dates (counted
 * inclusively), so the amount is Quantity x Rate x those days. A line without both
 * dates keeps whatever day count it already has.
 */
export function withCalculatedAmount(item: InvoiceItem): InvoiceItem {
  const hasDates =
    item.calculationType === 'daily' && Boolean(item.fromDate) && Boolean(item.toDate);

  const days = hasDates ? daysBetween(item.fromDate, item.toDate) : item.days;

  const { amount } = calculateItemAmount({ ...item, days });
  return { ...item, days, amount };
}

/** Sum of every line's gross amount. */
export function calculateSubtotal(items: InvoiceItem[]): number {
  return round2(
    items.reduce((sum, item) => round2(sum + calculateItemAmount(item).gross), 0),
  );
}

/** Sum of every line's discount. */
export function calculateItemDiscountTotal(items: InvoiceItem[]): number {
  return round2(
    items.reduce((sum, item) => round2(sum + calculateItemAmount(item).discount), 0),
  );
}

/** The tax block for a given taxable amount. */
export interface GstBreakdown {
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  igstRate: number;
  igstAmount: number;
  totalTax: number;
}

/**
 * Split a combined GST percentage into the applicable heads.
 *
 * Intra-state supply is charged as CGST + SGST at half the rate each; inter-state
 * supply is charged whole as IGST. The two never apply together.
 */
export function calculateGST(
  taxableAmount: number,
  gstRate: number,
  gstType: GstType,
): GstBreakdown {
  const base = Math.max(0, round2(toSafeNumber(taxableAmount)));
  const rate = Math.min(100, Math.max(0, toSafeNumber(gstRate)));

  const empty: GstBreakdown = {
    cgstRate: 0,
    cgstAmount: 0,
    sgstRate: 0,
    sgstAmount: 0,
    igstRate: 0,
    igstAmount: 0,
    totalTax: 0,
  };

  if (gstType === 'NONE' || rate === 0) return empty;

  if (gstType === 'IGST') {
    const igstAmount = round2((base * rate) / 100);
    return { ...empty, igstRate: rate, igstAmount, totalTax: igstAmount };
  }

  const halfRate = round2(rate / 2);
  const cgstAmount = round2((base * halfRate) / 100);
  const sgstAmount = round2((base * halfRate) / 100);
  return {
    ...empty,
    cgstRate: halfRate,
    cgstAmount,
    sgstRate: halfRate,
    sgstAmount,
    totalTax: round2(cgstAmount + sgstAmount),
  };
}

/**
 * The nearest-rupee adjustment for a total.
 *
 * Returns the signed delta to add, so 299132.96 yields +0.04 and 100.60 yields -0.60.
 */
export function calculateRoundOff(total: number, enabled = true): number {
  if (!enabled) return 0;
  const safe = round2(toSafeNumber(total));
  return round2(roundToRupee(safe) - safe);
}

export interface TotalsOptions {
  gstRate: number;
  gstType: GstType;
  roundOffEnabled?: boolean;
  /** An additional flat discount applied on top of per-line discounts. */
  invoiceDiscount?: number;
}

/** Compute the complete money block for a set of line items. */
export function calculateInvoiceTotals(
  items: InvoiceItem[],
  options: TotalsOptions,
): InvoiceTotals {
  const safeItems = Array.isArray(items) ? items : [];

  const subtotal = calculateSubtotal(safeItems);
  const itemDiscount = calculateItemDiscountTotal(safeItems);
  const extraDiscount = Math.max(0, toSafeNumber(options.invoiceDiscount, 0));

  // The combined discount can never exceed what was actually billed.
  const discount = round2(Math.min(round2(itemDiscount + extraDiscount), subtotal));
  const taxableAmount = round2(subtotal - discount);

  const gst = calculateGST(taxableAmount, options.gstRate, options.gstType);
  const preRoundTotal = round2(taxableAmount + gst.totalTax);
  const roundOff = calculateRoundOff(preRoundTotal, options.roundOffEnabled ?? true);
  const grandTotal = round2(preRoundTotal + roundOff);

  return {
    subtotal,
    discount,
    taxableAmount,
    cgstRate: gst.cgstRate,
    cgstAmount: gst.cgstAmount,
    sgstRate: gst.sgstRate,
    sgstAmount: gst.sgstAmount,
    igstRate: gst.igstRate,
    igstAmount: gst.igstAmount,
    totalTax: gst.totalTax,
    roundOff,
    grandTotal,
  };
}

/**
 * Decide whether a supply is intra-state (CGST+SGST) or inter-state (IGST).
 *
 * Both GSTINs carry the supplier's and recipient's state in their first two digits;
 * when either is missing we fall back to comparing the place of supply with the
 * business's own state, and default to intra-state, which is the common case.
 */
export function suggestGstType(
  businessGstin?: string | null,
  customerGstin?: string | null,
  businessState?: string | null,
  placeOfSupply?: string | null,
): GstType {
  // Imported lazily to keep this module free of import cycles at load time.
  const businessCode = extractStateCode(businessGstin);
  const customerCode = extractStateCode(customerGstin);

  if (businessCode && customerCode) {
    return businessCode === customerCode ? 'CGST_SGST' : 'IGST';
  }

  if (businessState && placeOfSupply) {
    const a = businessState.trim().toLowerCase();
    const b = placeOfSupply.trim().toLowerCase();
    if (a && b && a !== b) return 'IGST';
  }

  return 'CGST_SGST';
}

function extractStateCode(gstin?: string | null): string | null {
  if (!gstin) return null;
  const value = gstin.replace(/\s+/g, '').toUpperCase();
  if (value.length < 2) return null;
  const code = value.slice(0, 2);
  return /^[0-9]{2}$/.test(code) ? code : null;
}

/** Recalculate an entire invoice's items and totals, returning a new invoice object. */
export function recalculateInvoice(
  invoice: Invoice,
  roundOffEnabled = true,
): Invoice {
  const safeItems = Array.isArray(invoice.items) ? invoice.items : [];
  const items = safeItems.map(withCalculatedAmount);
  const totals = calculateInvoiceTotals(items, {
    gstRate: invoice.gstRate,
    gstType: invoice.gstType,
    roundOffEnabled,
  });

  return {
    ...invoice,
    items,
    subtotal: totals.subtotal,
    discount: totals.discount,
    taxableAmount: totals.taxableAmount,
    cgstRate: totals.cgstRate,
    cgstAmount: totals.cgstAmount,
    sgstRate: totals.sgstRate,
    sgstAmount: totals.sgstAmount,
    igstRate: totals.igstRate,
    igstAmount: totals.igstAmount,
    roundOff: totals.roundOff,
    grandTotal: totals.grandTotal,
  };
}
