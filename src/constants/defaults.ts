import type { InvoiceSettings } from '@/types/models';

export const DEFAULT_INVOICE_SETTINGS: InvoiceSettings = {
  invoicePrefix: 'INV',
  startingNumber: 1,
  numberPadding: 4,
  defaultGstRate: 18,
  defaultGstType: 'CGST_SGST',
  defaultPaymentTerms: 'Payment due within 30 days',
  defaultPlaceOfSupply: '',
  currency: 'INR',
  roundOffEnabled: true,
  showLogo: true,
  showBankDetails: true,
  showAmountInWords: true,
  showSignature: true,
  templateId: 'classic',
};

export const INVOICE_STATUS_LABELS = {
  DRAFT: 'Draft',
  GENERATED: 'Generated',
  PAID: 'Paid',
  PENDING: 'Pending',
  CANCELLED: 'Cancelled',
} as const;

/** Directory (under the app's document directory) where generated PDFs are kept. */
export const PDF_DIRECTORY = 'invoices';
