/**
 * Sample data, loaded once on first launch.
 *
 * This is the real MAGAMU VADAGAI NILAYAM bill the app was modelled on (Bill No 19),
 * so a fresh install is immediately usable and the PDF output can be compared against
 * the paper original. Every record is ordinary editable data; nothing here is
 * special-cased.
 */

import type {
  BusinessProfile,
  Customer,
  Invoice,
  InvoiceItem,
  InvoiceSettings,
  Product,
} from '@/types/models';
import { recalculateInvoice } from '@/services/invoiceCalculationService';
import { DEFAULT_INVOICE_SETTINGS } from '@/constants/defaults';

export const SEED_BUSINESS: BusinessProfile = {
  id: 'biz_magamu',
  businessName: 'MAGAMU VADAGAI NILAYAM',
  address: 'No.525, Mela Street, Sengipatti',
  city: 'Sengipatti',
  district: 'Thanjavur',
  state: 'Tamil Nadu',
  pincode: '613402',
  phone: '7094371454',
  gstin: '33CWLPG9836K1ZZ',
  bankDetails: {
    accountHolderName: 'MAGAMU VADAGAI NILAYAM',
    bankName: 'City Union Bank',
    accountNumber: '510909010175147',
    ifsc: 'CIUB0000538',
  },
};

export const SEED_CUSTOMERS: Customer[] = [
  {
    id: 'cust_tamilarasan',
    name: 'TAMILARASAN CONTRACTOR',
    address: '349, Middle Street, Thalavapalayam',
    city: 'Papanasam',
    district: 'Thanjavur',
    state: 'Tamil Nadu',
    pincode: '613501',
    gstin: '33AHYPT2162M1ZL',
    placeOfSupply: 'Thanjavur',
  },
];

/**
 * The hire items from the bill, named as the bill book writes them -- two of the three
 * in Tamil. The PDF templates name a Tamil-capable face ahead of the Latin one so these
 * print as real glyphs; see SERIF_STACK in src/pdf/styles.ts.
 */
export const SEED_PRODUCTS: Product[] = [
  { id: 'prod_3x2', name: '3 x 2', unit: 'Nos', defaultRate: 2, gstRate: 18 },
  { id: 'prod_jacky', name: 'ஜாக்கி', unit: 'Nos', defaultRate: 3, gstRate: 18 },
  { id: 'prod_span', name: 'ஸ்பேன்', unit: 'Nos', defaultRate: 4, gstRate: 18 },
];

/** Bill No 19 was raised for 27/06/26 to 12/08/26 -- 47 days, counted inclusively. */
const PERIOD_FROM = '2026-06-27';
const PERIOD_TO = '2026-08-12';

const SEED_ITEMS: InvoiceItem[] = [
  {
    id: 'item_seed_1',
    productId: 'prod_3x2',
    name: '3 x 2',
    unit: 'Nos',
    quantity: 2500,
    rate: 2,
    calculationType: 'daily',
    fromDate: PERIOD_FROM,
    toDate: PERIOD_TO,
    gstRate: 18,
    amount: 0,
  },
  {
    id: 'item_seed_2',
    productId: 'prod_jacky',
    name: 'ஜாக்கி',
    unit: 'Nos',
    quantity: 800,
    rate: 3,
    calculationType: 'daily',
    fromDate: PERIOD_FROM,
    toDate: PERIOD_TO,
    gstRate: 18,
    amount: 0,
  },
  {
    id: 'item_seed_3',
    productId: 'prod_span',
    name: 'ஸ்பேன்',
    unit: 'Nos',
    quantity: 400,
    rate: 4,
    calculationType: 'daily',
    fromDate: PERIOD_FROM,
    toDate: PERIOD_TO,
    gstRate: 18,
    amount: 0,
  },
];

export const SEED_SETTINGS: InvoiceSettings = {
  ...DEFAULT_INVOICE_SETTINGS,
  // The bill book numbers invoices plainly -- "Bill No. 19" -- so no prefix and no
  // zero padding. The next invoice after the seeded one is simply 20.
  invoicePrefix: '',
  numberPadding: 1,
  startingNumber: 19,
  defaultPlaceOfSupply: 'Thanjavur',
};

/**
 * Bill No 19, recomputed by the engine rather than transcribed.
 *
 * The totals are deliberately not hard-coded: running the real calculation over the
 * real line items is what proves the engine reproduces the paper bill's Rs 4,99,140.
 * Each line carries its own hire dates; the engine derives the day count from them.
 */
export function buildSeedInvoice(): Invoice {
  const now = new Date('2026-08-12T10:00:00.000Z').toISOString();
  const customer = SEED_CUSTOMERS[0]!;

  const base: Invoice = {
    id: 'inv_seed_19',
    invoiceNumber: '19',
    invoiceDate: '2026-08-12',
    customerId: customer.id,
    customerSnapshot: { ...customer },
    items: SEED_ITEMS,
    placeOfSupply: 'Thanjavur',
    gstType: 'CGST_SGST',
    gstRate: 18,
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
    status: 'GENERATED',
    templateId: 'classic',
    createdAt: now,
    updatedAt: now,
  };

  return recalculateInvoice(base, SEED_SETTINGS.roundOffEnabled);
}
