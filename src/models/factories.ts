/**
 * Factories for new domain objects.
 *
 * Keeping these in one place means a new invoice always starts from the same shape,
 * whether it was created from the dashboard, duplicated, or seeded.
 */

import type {
  BusinessProfile,
  Customer,
  Invoice,
  InvoiceItem,
  InvoiceSettings,
  Product,
} from '@/types/models';
import { generateId } from '@/utils/id';
import { todayISO } from '@/utils/date';

export function createEmptyCustomer(): Customer {
  return { id: generateId('cust'), name: '', address: '' };
}

export function createEmptyProduct(): Product {
  return { id: generateId('prod'), name: '', defaultRate: 0, gstRate: 0 };
}

export function createEmptyBusinessProfile(): BusinessProfile {
  return { id: generateId('biz'), businessName: '', address: '', phone: '' };
}

export function createEmptyItem(overrides: Partial<InvoiceItem> = {}): InvoiceItem {
  return {
    id: generateId('item'),
    name: '',
    quantity: 1,
    rate: 0,
    days: 1,
    calculationType: 'daily',
    amount: 0,
    ...overrides,
  };
}

/** Build a line item pre-filled from a saved product. */
export function createItemFromProduct(product: Product): InvoiceItem {
  return createEmptyItem({
    productId: product.id,
    name: product.name,
    description: product.description,
    unit: product.unit,
    rate: product.defaultRate ?? 0,
    gstRate: product.gstRate,
  });
}

export interface NewInvoiceInput {
  invoiceNumber: string;
  customer: Customer;
  settings: InvoiceSettings;
  items?: InvoiceItem[];
}

/** A blank invoice, ready for the create flow to fill in. */
export function createEmptyInvoice(input: NewInvoiceInput): Invoice {
  const now = new Date().toISOString();
  return {
    id: generateId('inv'),
    invoiceNumber: input.invoiceNumber,
    invoiceDate: todayISO(),
    customerId: input.customer.id,
    customerSnapshot: { ...input.customer },
    items: input.items ?? [],
    placeOfSupply: input.customer.placeOfSupply ?? input.settings.defaultPlaceOfSupply,
    gstType: input.settings.defaultGstType,
    gstRate: input.settings.defaultGstRate,
    subtotal: 0,
    discount: 0,
    taxableAmount: 0,
    cgstRate: 0,
    cgstAmount: 0,
    sgstRate: 0,
    sgstAmount: 0,
    igstRate: 0,
    igstAmount: 0,
    roundOff: 0,
    grandTotal: 0,
    status: 'DRAFT',
    templateId: input.settings.templateId,
    notes: input.settings.defaultPaymentTerms,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Copy an invoice for re-issue.
 *
 * Customer, items, GST and payment details carry over; the identity of the document
 * does not. The copy gets a fresh id, a fresh number, today's date and DRAFT status,
 * and drops the original's generated PDF.
 */
export function duplicateInvoice(source: Invoice, invoiceNumber: string): Invoice {
  const now = new Date().toISOString();
  return {
    ...source,
    id: generateId('inv'),
    invoiceNumber,
    invoiceDate: todayISO(),
    dueDate: undefined,
    status: 'DRAFT',
    pdfUri: undefined,
    items: source.items.map((item) => ({ ...item, id: generateId('item') })),
    customerSnapshot: { ...source.customerSnapshot },
    createdAt: now,
    updatedAt: now,
  };
}
