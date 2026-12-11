/**
 * Core domain model for the invoicing app.
 *
 * Everything here is plain data: it is what gets serialised into AsyncStorage and
 * what the PDF templates read. Nothing in this file imports from React or Expo so
 * that the calculation engine stays unit-testable in a plain Node environment.
 */

/** How a line item's gross amount is derived. */
export type CalculationType = 'daily' | 'quantity' | 'manual';

/** Which tax heads apply to the invoice. */
export type GstType = 'CGST_SGST' | 'IGST' | 'NONE';

/** Lifecycle of an invoice. */
export type InvoiceStatus = 'DRAFT' | 'GENERATED' | 'PAID' | 'PENDING' | 'CANCELLED';

/** Available PDF layouts. */
export type TemplateId = 'classic' | 'modern' | 'compact';

/** Colour scheme preference. */
export type ThemeMode = 'system' | 'light' | 'dark';

export interface BankDetails {
  accountHolderName: string;
  bankName: string;
  accountNumber: string;
  ifsc: string;
  branch?: string;
}

export interface BusinessProfile {
  id: string;
  businessName: string;
  subtitle?: string;
  address: string;
  city?: string;
  district?: string;
  state?: string;
  pincode?: string;
  phone: string;
  alternatePhone?: string;
  email?: string;
  gstin?: string;
  pan?: string;
  /** Local file URI of the logo. Converted to a base64 data URI at PDF render time. */
  logoUri?: string;
  /** Local file URI of the authorised signatory's signature. */
  signatureUri?: string;
  bankDetails?: BankDetails;
}

export interface Customer {
  id: string;
  name: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address: string;
  city?: string;
  district?: string;
  state?: string;
  pincode?: string;
  gstin?: string;
  pan?: string;
  placeOfSupply?: string;
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  unit?: string;
  defaultRate?: number;
  hsnCode?: string;
  gstRate?: number;
}

export interface InvoiceItem {
  id: string;
  productId?: string;
  name: string;
  description?: string;
  /** ISO date string (yyyy-mm-dd). Only meaningful for `daily` items. */
  fromDate?: string;
  /** ISO date string (yyyy-mm-dd). Only meaningful for `daily` items. */
  toDate?: string;
  quantity: number;
  rate: number;
  /** Inclusive day count between fromDate and toDate. Only used when calculationType is `daily`. */
  days?: number;
  unit?: string;
  calculationType: CalculationType;
  /** Used verbatim as the gross amount when calculationType is `manual`. */
  manualAmount?: number;
  /** Absolute rupee discount subtracted from this line's gross amount. */
  discount?: number;
  /** Carried from the product for reference; invoice-level GST is what actually gets charged. */
  gstRate?: number;
  /** Net line amount after discount. Always derived, never typed by the user. */
  amount: number;
  remarks?: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  /** ISO date string (yyyy-mm-dd). */
  invoiceDate: string;
  /** ISO date string (yyyy-mm-dd). */
  dueDate?: string;

  customerId: string;
  /**
   * A frozen copy of the customer as they were when the invoice was raised.
   * Editing or deleting the customer later must never mutate a historical invoice.
   */
  customerSnapshot: Customer;

  items: InvoiceItem[];

  placeOfSupply?: string;

  /**
   * @deprecated Legacy invoice-wide hire period from older saved invoices. Hire dates
   * now live on each line item (`fromDate`/`toDate`); this is never written for new
   * invoices and is only read as a fallback when suggesting the next period.
   */
  periodFrom?: string;
  periodTo?: string;

  gstType: GstType;
  /** The combined GST percentage. Split across CGST/SGST or applied whole as IGST. */
  gstRate: number;

  subtotal: number;
  discount: number;
  taxableAmount: number;

  cgstRate: number;
  cgstAmount: number;

  sgstRate: number;
  sgstAmount: number;

  igstRate: number;
  igstAmount: number;

  roundOff: number;
  grandTotal: number;

  status: InvoiceStatus;
  notes?: string;
  /** Template used the last time a PDF was produced for this invoice. */
  templateId?: TemplateId;
  /** Local file URI of the most recently generated PDF, if any. */
  pdfUri?: string;

  createdAt: string;
  updatedAt: string;
}

export interface InvoiceSettings {
  invoicePrefix: string;
  startingNumber: number;
  /** Zero-padding width for the numeric part, e.g. 4 -> INV-0001. */
  numberPadding: number;
  defaultGstRate: number;
  defaultGstType: GstType;
  defaultPaymentTerms?: string;
  defaultPlaceOfSupply?: string;
  currency: string;
  roundOffEnabled: boolean;
  showLogo: boolean;
  showBankDetails: boolean;
  showAmountInWords: boolean;
  showSignature: boolean;
  templateId: TemplateId;
  /**
   * Android SAF tree URI of the folder chosen for downloaded PDFs.
   *
   * Android grants an app write access to one folder at a time and the grant is
   * persisted, so remembering it turns every download after the first into one tap.
   */
  downloadFolderUri?: string;
}

/** The computed money block for an invoice. Produced by the calculation engine. */
export interface InvoiceTotals {
  subtotal: number;
  discount: number;
  taxableAmount: number;
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  igstRate: number;
  igstAmount: number;
  totalTax: number;
  roundOff: number;
  grandTotal: number;
}
