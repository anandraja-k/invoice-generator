import { buildSeedInvoice, SEED_BUSINESS, SEED_CUSTOMERS, SEED_SETTINGS } from '@/models/seed';
import { DEFAULT_INVOICE_SETTINGS } from '@/constants/defaults';
import { duplicateInvoice } from '@/models/factories';
import { isValidGstin, isValidIfsc, isValidPhone } from '@/utils/validators';
import { numberToWords } from '@/utils/numberToWords';

describe('seed invoice', () => {
  const invoice = buildSeedInvoice();

  it('reproduces the printed grand total of the original paper bill', () => {
    expect(invoice.subtotal).toBe(423000);
    expect(invoice.cgstAmount).toBe(38070);
    expect(invoice.sgstAmount).toBe(38070);
    expect(invoice.igstAmount).toBe(0);
    // The bill's figures are exact, so nothing needs rounding away.
    expect(invoice.roundOff).toBe(0);
    expect(invoice.grandTotal).toBe(499140);
  });

  it('carries the hire period on each line, not on the invoice', () => {
    expect(invoice.periodFrom).toBeUndefined();
    expect(invoice.periodTo).toBeUndefined();
  });

  it('bills every line for 47 inclusive days, derived from its own dates', () => {
    expect(invoice.items).toHaveLength(3);
    for (const item of invoice.items) {
      expect(item.days).toBe(47);
      expect(item.fromDate).toBe('2026-06-27');
      expect(item.toDate).toBe('2026-08-12');
    }
  });

  it('computes the line amounts written on the paper bill', () => {
    expect(invoice.items.map((i) => i.amount)).toEqual([235000, 112800, 75200]);
  });

  it('is numbered plainly, the way the bill book is', () => {
    expect(invoice.invoiceNumber).toBe('19');
  });

  it('renders the amount in words', () => {
    expect(numberToWords(invoice.grandTotal)).toBe(
      'Rupees Four Lakh Ninety Nine Thousand One Hundred Forty Only',
    );
  });

  it('keeps a frozen copy of the customer', () => {
    expect(invoice.customerSnapshot.name).toBe('TAMILARASAN CONTRACTOR');
    expect(invoice.customerSnapshot).not.toBe(SEED_CUSTOMERS[0]);
  });
});

describe('seed reference data', () => {
  it('carries valid identifiers, so validation never rejects its own sample data', () => {
    expect(isValidGstin(SEED_BUSINESS.gstin)).toBe(true);
    expect(isValidGstin(SEED_CUSTOMERS[0]!.gstin)).toBe(true);
    expect(isValidPhone(SEED_BUSINESS.phone)).toBe(true);
    expect(isValidIfsc(SEED_BUSINESS.bankDetails?.ifsc)).toBe(true);
  });

  it('is an intra-state supply, matching the CGST+SGST on the bill', () => {
    expect(SEED_BUSINESS.gstin?.slice(0, 2)).toBe(SEED_CUSTOMERS[0]!.gstin?.slice(0, 2));
  });

  it('carries the real GSTINs from the bill', () => {
    expect(SEED_BUSINESS.gstin).toBe('33CWLPG9836K1ZZ');
    expect(SEED_CUSTOMERS[0]!.gstin).toBe('33AHYPT2162M1ZL');
  });
});

describe('duplicateInvoice', () => {
  const source = buildSeedInvoice();
  const copy = duplicateInvoice(source, '20');

  it('carries over the billing content', () => {
    expect(copy.customerId).toBe(source.customerId);
    expect(copy.items).toHaveLength(source.items.length);
    expect(copy.grandTotal).toBe(source.grandTotal);
    expect(copy.gstType).toBe(source.gstType);
  });

  it('takes a new identity and resets the document state', () => {
    expect(copy.id).not.toBe(source.id);
    expect(copy.invoiceNumber).toBe('20');
    expect(copy.status).toBe('DRAFT');
    expect(copy.pdfUri).toBeUndefined();
    expect(copy.invoiceDate).not.toBe(source.invoiceDate);
  });

  it('gives the copied items their own ids so edits do not bleed across invoices', () => {
    const sourceIds = source.items.map((i) => i.id);
    for (const item of copy.items) {
      expect(sourceIds).not.toContain(item.id);
    }
  });
});


describe('default settings', () => {
  // Classic is the template that mirrors the paper bill, so it is what a fresh
  // install must start on. The other two are opt-in from Settings.
  it('starts a fresh install on the Classic template', () => {
    expect(DEFAULT_INVOICE_SETTINGS.templateId).toBe('classic');
    expect(SEED_SETTINGS.templateId).toBe('classic');
    expect(buildSeedInvoice().templateId).toBe('classic');
  });

  it('keeps the bill-book numbering and Thanjavur defaults', () => {
    expect(SEED_SETTINGS.invoicePrefix).toBe('');
    expect(SEED_SETTINGS.numberPadding).toBe(1);
    expect(SEED_SETTINGS.startingNumber).toBe(19);
    expect(SEED_SETTINGS.defaultPlaceOfSupply).toBe('Thanjavur');
  });

  it('defaults GST to 18% split as CGST + SGST', () => {
    expect(SEED_SETTINGS.defaultGstRate).toBe(18);
    expect(SEED_SETTINGS.defaultGstType).toBe('CGST_SGST');
  });

  it('has no download folder chosen until the user picks one', () => {
    expect(DEFAULT_INVOICE_SETTINGS.downloadFolderUri).toBeUndefined();
  });
});
