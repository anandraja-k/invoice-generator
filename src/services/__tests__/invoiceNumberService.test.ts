import {
  formatInvoiceNumber,
  generateInvoiceNumber,
  highestSequence,
  isInvoiceNumberAvailable,
  nextSequence,
  parseInvoiceSequence,
} from '@/services/invoiceNumberService';
import { DEFAULT_INVOICE_SETTINGS } from '@/constants/defaults';
import type { Invoice, InvoiceSettings } from '@/types/models';

const settings: InvoiceSettings = { ...DEFAULT_INVOICE_SETTINGS };

/** Minimal invoice stub; only the number matters to this service. */
function invoice(id: string, invoiceNumber: string): Invoice {
  return { id, invoiceNumber } as Invoice;
}

describe('parseInvoiceSequence', () => {
  it('reads the numeric tail', () => {
    expect(parseInvoiceSequence('INV-0007', 'INV')).toBe(7);
    expect(parseInvoiceSequence('INV/0007', 'INV')).toBe(7);
    expect(parseInvoiceSequence('INV0007', 'INV')).toBe(7);
  });

  it('ignores numbers under a different prefix', () => {
    expect(parseInvoiceSequence('BILL-0007', 'INV')).toBeNull();
  });

  it('ignores numbers it cannot parse', () => {
    expect(parseInvoiceSequence('INV-ABC', 'INV')).toBeNull();
    expect(parseInvoiceSequence('', 'INV')).toBeNull();
  });
});

describe('highestSequence / nextSequence', () => {
  it('finds the highest used number regardless of order', () => {
    const invoices = [invoice('a', 'INV-0003'), invoice('b', 'INV-0011'), invoice('c', 'INV-0007')];
    expect(highestSequence(invoices, 'INV')).toBe(11);
  });

  it('returns zero when nothing matches', () => {
    expect(highestSequence([], 'INV')).toBe(0);
  });

  it('respects the configured starting number on a fresh install', () => {
    expect(nextSequence({ ...settings, startingNumber: 38 }, [])).toBe(38);
  });

  it('continues past existing invoices even if the starting number is lower', () => {
    const invoices = [invoice('a', 'INV-0100')];
    expect(nextSequence({ ...settings, startingNumber: 1 }, invoices)).toBe(101);
  });
});

describe('formatInvoiceNumber', () => {
  it('zero-pads to the configured width', () => {
    expect(formatInvoiceNumber(1, settings)).toBe('INV-0001');
    expect(formatInvoiceNumber(38, settings)).toBe('INV-0038');
    expect(formatInvoiceNumber(1, { ...settings, numberPadding: 2 })).toBe('INV-01');
  });

  it('uses a custom prefix', () => {
    expect(formatInvoiceNumber(5, { ...settings, invoicePrefix: 'LMA' })).toBe('LMA-0005');
  });
});

describe('generateInvoiceNumber', () => {
  it('starts at the configured starting number', () => {
    expect(generateInvoiceNumber(settings, [])).toBe('INV-0001');
  });

  it('increments past the highest existing invoice', () => {
    const invoices = [invoice('a', 'INV-0001'), invoice('b', 'INV-0002')];
    expect(generateInvoiceNumber(settings, invoices)).toBe('INV-0003');
  });

  it('does not reuse a number after the newest invoice is deleted', () => {
    // INV-0003 was deleted; the next number must still be INV-0004, not INV-0003,
    // because a reused invoice number would be a compliance problem.
    const invoices = [invoice('a', 'INV-0001'), invoice('b', 'INV-0004')];
    expect(generateInvoiceNumber(settings, invoices)).toBe('INV-0005');
  });

  it('skips over a hand-entered number that would collide', () => {
    const invoices = [invoice('a', 'INV-0001'), invoice('b', 'INV-0002')];
    // Someone typed INV-0003 by hand on an invoice that also exists.
    invoices.push(invoice('c', 'INV-0003'));
    expect(generateInvoiceNumber(settings, invoices)).toBe('INV-0004');
  });

  it('ignores the invoice being edited when checking for collisions', () => {
    const invoices = [invoice('a', 'INV-0001')];
    expect(generateInvoiceNumber(settings, invoices, 'a')).toBe('INV-0001');
  });

  it('honours a custom prefix without colliding with the old one', () => {
    const invoices = [invoice('a', 'INV-0009')];
    expect(generateInvoiceNumber({ ...settings, invoicePrefix: 'BILL' }, invoices)).toBe('BILL-0001');
  });
});

describe('isInvoiceNumberAvailable', () => {
  it('rejects a number already in use', () => {
    const invoices = [invoice('a', 'INV-0001')];
    expect(isInvoiceNumberAvailable('INV-0001', invoices)).toBe(false);
  });

  it('accepts a free number', () => {
    expect(isInvoiceNumberAvailable('INV-0002', [invoice('a', 'INV-0001')])).toBe(true);
  });

  it('lets an invoice keep its own number while editing', () => {
    const invoices = [invoice('a', 'INV-0001')];
    expect(isInvoiceNumberAvailable('INV-0001', invoices, 'a')).toBe(true);
  });

  it('rejects an empty number', () => {
    expect(isInvoiceNumberAvailable('   ', [])).toBe(false);
  });
});


describe('plain numbering (no prefix)', () => {
  // The MAGAMU bill book numbers invoices plainly: "Bill No. 19".
  const plain: InvoiceSettings = {
    ...DEFAULT_INVOICE_SETTINGS,
    invoicePrefix: '',
    numberPadding: 1,
    startingNumber: 19,
  };

  it('formats a bare number with no separator', () => {
    expect(formatInvoiceNumber(19, plain)).toBe('19');
    expect(formatInvoiceNumber(20, plain)).toBe('20');
  });

  it('still zero-pads when asked', () => {
    expect(formatInvoiceNumber(7, { ...plain, numberPadding: 3 })).toBe('007');
  });

  it('reads a bare number back', () => {
    expect(parseInvoiceSequence('19', '')).toBe(19);
    expect(parseInvoiceSequence('007', '')).toBe(7);
  });

  it('continues from the highest bill already in the book', () => {
    const invoices = [invoice('a', '19'), invoice('b', '18')];
    expect(generateInvoiceNumber(plain, invoices)).toBe('20');
  });

  it('starts at the configured number on a fresh install', () => {
    expect(generateInvoiceNumber(plain, [])).toBe('19');
  });

  it('does not mistake a prefixed number for a bare one', () => {
    expect(parseInvoiceSequence('INV-0019', '')).toBeNull();
  });
});
