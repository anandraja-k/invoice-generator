import {
  calculateGST,
  calculateInvoiceTotals,
  calculateItemAmount,
  calculateItemDiscountTotal,
  calculateRoundOff,
  calculateSubtotal,
  recalculateInvoice,
  suggestGstType,
  withCalculatedAmount,
} from '@/services/invoiceCalculationService';
import type { Invoice, InvoiceItem } from '@/types/models';

/** Build a line item without repeating every field in each test. */
function item(overrides: Partial<InvoiceItem> = {}): InvoiceItem {
  return {
    id: 'item_1',
    name: 'Test item',
    quantity: 0,
    rate: 0,
    calculationType: 'quantity',
    amount: 0,
    ...overrides,
  };
}

/** A four-line rental invoice, kept as a second worked example alongside the seed. */
const SAMPLE_ITEMS: InvoiceItem[] = [
  item({ id: '1', name: "3'x2' Sheets", calculationType: 'daily', quantity: 1370, rate: 1.75, days: 31 }),
  item({ id: '2', name: 'Jocky 2m', calculationType: 'daily', quantity: 365, rate: 2.8, days: 31 }),
  item({ id: '3', name: 'Jacky 2.5', calculationType: 'daily', quantity: 789, rate: 4.0, days: 31 }),
  item({ id: '4', name: 'Span', calculationType: 'daily', quantity: 356, rate: 4.5, days: 31 }),
];

describe('calculateItemAmount', () => {
  it('multiplies quantity, rate and days for daily rental lines', () => {
    const result = calculateItemAmount(
      item({ calculationType: 'daily', quantity: 100, rate: 10, days: 5 }),
    );
    expect(result.gross).toBe(5000);
    expect(result.amount).toBe(5000);
  });

  it('reproduces each line of the sample bill', () => {
    expect(calculateItemAmount(SAMPLE_ITEMS[0]!).amount).toBe(74322.5);
    expect(calculateItemAmount(SAMPLE_ITEMS[1]!).amount).toBe(31682);
    expect(calculateItemAmount(SAMPLE_ITEMS[2]!).amount).toBe(97836);
    expect(calculateItemAmount(SAMPLE_ITEMS[3]!).amount).toBe(49662);
  });

  it('multiplies only quantity and rate in quantity mode, ignoring days', () => {
    const result = calculateItemAmount(
      item({ calculationType: 'quantity', quantity: 12, rate: 250, days: 99 }),
    );
    expect(result.amount).toBe(3000);
  });

  it('uses the typed figure verbatim in manual mode', () => {
    const result = calculateItemAmount(
      item({ calculationType: 'manual', quantity: 5, rate: 5, manualAmount: 1234.56 }),
    );
    expect(result.amount).toBe(1234.56);
  });

  it('treats a missing manual amount as zero', () => {
    expect(calculateItemAmount(item({ calculationType: 'manual' })).amount).toBe(0);
  });

  it('returns zero when quantity, rate or days is zero', () => {
    expect(calculateItemAmount(item({ calculationType: 'daily', quantity: 0, rate: 10, days: 5 })).amount).toBe(0);
    expect(calculateItemAmount(item({ calculationType: 'daily', quantity: 10, rate: 0, days: 5 })).amount).toBe(0);
    expect(calculateItemAmount(item({ calculationType: 'daily', quantity: 10, rate: 10, days: 0 })).amount).toBe(0);
  });

  it('subtracts an item discount from the gross', () => {
    const result = calculateItemAmount(
      item({ calculationType: 'quantity', quantity: 10, rate: 100, discount: 250 }),
    );
    expect(result.gross).toBe(1000);
    expect(result.discount).toBe(250);
    expect(result.amount).toBe(750);
  });

  it('clamps a discount larger than the line to zero rather than going negative', () => {
    const result = calculateItemAmount(
      item({ calculationType: 'quantity', quantity: 1, rate: 100, discount: 500 }),
    );
    expect(result.discount).toBe(100);
    expect(result.amount).toBe(0);
  });

  it('clamps negative quantities, rates and days to zero', () => {
    const result = calculateItemAmount(
      item({ calculationType: 'daily', quantity: -10, rate: -5, days: -3 }),
    );
    expect(result.amount).toBe(0);
  });

  it('survives NaN and Infinity without producing a broken total', () => {
    const result = calculateItemAmount(
      item({ calculationType: 'quantity', quantity: Number.NaN, rate: Number.POSITIVE_INFINITY }),
    );
    expect(Number.isFinite(result.amount)).toBe(true);
    expect(result.amount).toBe(0);
  });

  it('rounds to two decimals rather than leaking float noise', () => {
    const result = calculateItemAmount(
      item({ calculationType: 'quantity', quantity: 3, rate: 0.1 }),
    );
    expect(result.amount).toBe(0.3);
  });
});

describe('withCalculatedAmount', () => {
  it('derives days inclusively from the date range', () => {
    const result = withCalculatedAmount(
      item({
        calculationType: 'daily',
        quantity: 1370,
        rate: 1.75,
        fromDate: '2024-10-16',
        toDate: '2024-11-15',
      }),
    );
    // 16 Oct to 15 Nov inclusive is 31 days, exactly as printed on the paper bill.
    expect(result.days).toBe(31);
    expect(result.amount).toBe(74322.5);
  });

  it('fills in a missing day count from the date range', () => {
    const result = withCalculatedAmount(
      item({
        calculationType: 'daily',
        quantity: 10,
        rate: 1,
        fromDate: '2024-10-16',
        toDate: '2024-11-15',
        days: undefined,
      }),
    );
    expect(result.days).toBe(31);
  });

  it('always counts days from the line\'s own dates, replacing a stale day count', () => {
    // A line's days are derived from its hire dates; a stored 20 is restated as 31.
    const result = withCalculatedAmount(
      item({
        calculationType: 'daily',
        quantity: 10,
        rate: 2,
        fromDate: '2024-10-16',
        toDate: '2024-11-15',
        days: 20,
      }),
    );
    expect(result.days).toBe(31);
    expect(result.amount).toBe(620);
  });

  it('leaves days untouched for non-daily lines', () => {
    const result = withCalculatedAmount(
      item({ calculationType: 'quantity', quantity: 2, rate: 50, days: 7 }),
    );
    expect(result.days).toBe(7);
    expect(result.amount).toBe(100);
  });
});

describe('calculateSubtotal', () => {
  it('sums the sample bill to 253502.50', () => {
    expect(calculateSubtotal(SAMPLE_ITEMS)).toBe(253502.5);
  });

  it('returns zero for an empty invoice', () => {
    expect(calculateSubtotal([])).toBe(0);
  });

  it('sums gross amounts, before discounts', () => {
    const items = [
      item({ calculationType: 'quantity', quantity: 10, rate: 100, discount: 200 }),
      item({ calculationType: 'quantity', quantity: 5, rate: 100, discount: 100 }),
    ];
    expect(calculateSubtotal(items)).toBe(1500);
    expect(calculateItemDiscountTotal(items)).toBe(300);
  });
});

describe('calculateGST', () => {
  it('splits an intra-state rate into equal CGST and SGST halves', () => {
    const gst = calculateGST(253502.5, 18, 'CGST_SGST');
    expect(gst.cgstRate).toBe(9);
    expect(gst.sgstRate).toBe(9);
    expect(gst.cgstAmount).toBe(22815.23);
    expect(gst.sgstAmount).toBe(22815.23);
    expect(gst.igstAmount).toBe(0);
    expect(gst.totalTax).toBe(45630.46);
  });

  it('applies the whole rate as IGST for inter-state supply', () => {
    const gst = calculateGST(100000, 18, 'IGST');
    expect(gst.igstRate).toBe(18);
    expect(gst.igstAmount).toBe(18000);
    expect(gst.cgstAmount).toBe(0);
    expect(gst.sgstAmount).toBe(0);
    expect(gst.totalTax).toBe(18000);
  });

  it('charges nothing when the type is NONE', () => {
    const gst = calculateGST(100000, 18, 'NONE');
    expect(gst.totalTax).toBe(0);
  });

  it('charges nothing at a 0% rate', () => {
    expect(calculateGST(100000, 0, 'CGST_SGST').totalTax).toBe(0);
  });

  it('handles the 5, 12 and 28 percent slabs', () => {
    expect(calculateGST(1000, 5, 'CGST_SGST').totalTax).toBe(50);
    expect(calculateGST(1000, 12, 'CGST_SGST').totalTax).toBe(120);
    expect(calculateGST(1000, 28, 'IGST').totalTax).toBe(280);
  });

  it('clamps out-of-range rates into 0..100', () => {
    expect(calculateGST(1000, -5, 'IGST').totalTax).toBe(0);
    expect(calculateGST(1000, 250, 'IGST').igstRate).toBe(100);
  });

  it('never taxes a negative base', () => {
    expect(calculateGST(-5000, 18, 'IGST').totalTax).toBe(0);
  });
});

describe('calculateRoundOff', () => {
  it('rounds the sample bill up by four paise', () => {
    expect(calculateRoundOff(299132.96)).toBe(0.04);
  });

  it('rounds down when the paise are below fifty', () => {
    expect(calculateRoundOff(100.49)).toBe(-0.49);
  });

  it('rounds up at exactly fifty paise', () => {
    expect(calculateRoundOff(100.5)).toBe(0.5);
  });

  it('rounds up above fifty paise', () => {
    expect(calculateRoundOff(100.51)).toBe(0.49);
  });

  it('returns zero for an already-whole amount', () => {
    expect(calculateRoundOff(100)).toBe(0);
  });

  it('returns zero when round-off is switched off', () => {
    expect(calculateRoundOff(299132.96, false)).toBe(0);
  });
});

describe('calculateInvoiceTotals', () => {
  it('reproduces a four-line rental invoice end to end, including round-off', () => {
    const totals = calculateInvoiceTotals(SAMPLE_ITEMS, {
      gstRate: 18,
      gstType: 'CGST_SGST',
      roundOffEnabled: true,
    });

    expect(totals.subtotal).toBe(253502.5);
    expect(totals.discount).toBe(0);
    expect(totals.taxableAmount).toBe(253502.5);
    expect(totals.cgstRate).toBe(9);
    expect(totals.cgstAmount).toBe(22815.23);
    expect(totals.sgstRate).toBe(9);
    expect(totals.sgstAmount).toBe(22815.23);
    expect(totals.igstAmount).toBe(0);
    expect(totals.roundOff).toBe(0.04);
    // The figure printed on the original paper bill.
    expect(totals.grandTotal).toBe(299133);
  });

  it('leaves the fractional total intact when round-off is disabled', () => {
    const totals = calculateInvoiceTotals(SAMPLE_ITEMS, {
      gstRate: 18,
      gstType: 'CGST_SGST',
      roundOffEnabled: false,
    });
    expect(totals.roundOff).toBe(0);
    expect(totals.grandTotal).toBe(299132.96);
  });

  it('returns an all-zero block for an empty invoice', () => {
    const totals = calculateInvoiceTotals([], { gstRate: 18, gstType: 'CGST_SGST' });
    expect(totals.subtotal).toBe(0);
    expect(totals.taxableAmount).toBe(0);
    expect(totals.totalTax).toBe(0);
    expect(totals.grandTotal).toBe(0);
  });

  it('subtracts item discounts before taxing', () => {
    const items = [
      item({ calculationType: 'quantity', quantity: 10, rate: 1000, discount: 1000 }),
    ];
    const totals = calculateInvoiceTotals(items, { gstRate: 18, gstType: 'IGST' });
    expect(totals.subtotal).toBe(10000);
    expect(totals.discount).toBe(1000);
    expect(totals.taxableAmount).toBe(9000);
    expect(totals.igstAmount).toBe(1620);
    expect(totals.grandTotal).toBe(10620);
  });

  it('applies an invoice-level discount on top of line discounts', () => {
    const items = [item({ calculationType: 'quantity', quantity: 1, rate: 10000, discount: 500 })];
    const totals = calculateInvoiceTotals(items, {
      gstRate: 0,
      gstType: 'NONE',
      invoiceDiscount: 1500,
    });
    expect(totals.discount).toBe(2000);
    expect(totals.taxableAmount).toBe(8000);
    expect(totals.grandTotal).toBe(8000);
  });

  it('never lets the combined discount exceed the subtotal', () => {
    const items = [item({ calculationType: 'quantity', quantity: 1, rate: 100 })];
    const totals = calculateInvoiceTotals(items, {
      gstRate: 18,
      gstType: 'IGST',
      invoiceDiscount: 99999,
    });
    expect(totals.discount).toBe(100);
    expect(totals.taxableAmount).toBe(0);
    expect(totals.grandTotal).toBe(0);
  });

  it('handles a mix of calculation modes in one invoice', () => {
    const items = [
      item({ calculationType: 'daily', quantity: 100, rate: 2, days: 10 }),
      item({ calculationType: 'quantity', quantity: 50, rate: 20 }),
      item({ calculationType: 'manual', manualAmount: 1000 }),
    ];
    const totals = calculateInvoiceTotals(items, { gstRate: 0, gstType: 'NONE' });
    expect(totals.subtotal).toBe(4000);
  });

  it('stays exact across a large invoice', () => {
    const items = Array.from({ length: 100 }, (_, index) =>
      item({ id: `i${index}`, calculationType: 'quantity', quantity: 3, rate: 33.33 }),
    );
    const totals = calculateInvoiceTotals(items, { gstRate: 18, gstType: 'CGST_SGST' });
    expect(totals.subtotal).toBe(9999);
    expect(totals.grandTotal).toBe(11799);
  });
});

describe('suggestGstType', () => {
  it('picks CGST+SGST when both GSTINs share a state code', () => {
    expect(suggestGstType('33EZHPS1926P1ZQ', '33KPFPS5276N1ZZ')).toBe('CGST_SGST');
  });

  it('picks IGST when the state codes differ', () => {
    expect(suggestGstType('33EZHPS1926P1ZQ', '29KPFPS5276N1ZZ')).toBe('IGST');
  });

  it('falls back to comparing states when a GSTIN is missing', () => {
    expect(suggestGstType('33EZHPS1926P1ZQ', null, 'Tamil Nadu', 'Karnataka')).toBe('IGST');
    expect(suggestGstType(null, null, 'Tamil Nadu', 'Tamil Nadu')).toBe('CGST_SGST');
  });

  it('defaults to intra-state when nothing is known', () => {
    expect(suggestGstType()).toBe('CGST_SGST');
  });
});


describe('recalculateInvoice with per-item hire periods', () => {
  const FROM = '2026-06-27';
  const TO = '2026-08-12'; // 47 days inclusive, per the MAGAMU bill

  it('reproduces the MAGAMU bill end to end', () => {
    const invoice = {
      gstType: 'CGST_SGST',
      gstRate: 18,
      items: [
        item({ id: '1', name: '3 x 2', calculationType: 'daily', quantity: 2500, rate: 2, fromDate: FROM, toDate: TO }),
        item({ id: '2', name: 'ஜாக்கி', calculationType: 'daily', quantity: 800, rate: 3, fromDate: FROM, toDate: TO }),
        item({ id: '3', name: 'ஸ்பேன்', calculationType: 'daily', quantity: 400, rate: 4, fromDate: FROM, toDate: TO }),
      ],
    } as never;

    const result = recalculateInvoice(invoice, true);
    expect(result.items.map((line) => line.days)).toEqual([47, 47, 47]);
    expect(result.subtotal).toBe(423000);
    expect(result.cgstAmount).toBe(38070);
    expect(result.sgstAmount).toBe(38070);
    expect(result.roundOff).toBe(0);
    expect(result.grandTotal).toBe(499140);
  });

  it('bills each line for its own period', () => {
    const invoice = {
      gstType: 'CGST_SGST',
      gstRate: 0,
      items: [
        item({ id: 'a', calculationType: 'daily', quantity: 10, rate: 1, fromDate: FROM, toDate: TO }),
        // Returned early: 27 Jun to 16 Jul is 20 days.
        item({ id: 'b', calculationType: 'daily', quantity: 10, rate: 1, fromDate: FROM, toDate: '2026-07-16' }),
      ],
    } as never;

    const result = recalculateInvoice(invoice, false);
    expect(result.items.map((line) => line.days)).toEqual([47, 20]);
    expect(result.items.map((line) => line.amount)).toEqual([470, 200]);
    expect(result.subtotal).toBe(670);
  });

  it('ignores a legacy invoice-wide period and keeps the lines\' own dates', () => {
    const invoice = {
      periodFrom: FROM,
      periodTo: TO,
      gstType: 'CGST_SGST',
      gstRate: 18,
      items: [
        item({
          id: 'legacy',
          calculationType: 'daily',
          quantity: 1370,
          rate: 1.75,
          days: 31,
          fromDate: '2024-10-16',
          toDate: '2024-11-15',
        }),
      ],
    } as Invoice;

    const result = recalculateInvoice(invoice, true);
    expect(result.items[0]?.days).toBe(31);
    expect(result.items[0]?.fromDate).toBe('2024-10-16');
    expect(result.items[0]?.amount).toBe(74322.5);
  });
});
