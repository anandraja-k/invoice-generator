/**
 * The app's persistence layer.
 *
 * Everything the app knows lives here, in AsyncStorage, on the device. There is no
 * backend: the app is expected to work with no network at all. Collections are stored
 * whole rather than per-record, which keeps reads simple and is well within
 * AsyncStorage's limits for the volumes a single supplier produces.
 */

import { STORAGE_KEYS } from '@/constants/storageKeys';
import { DEFAULT_INVOICE_SETTINGS } from '@/constants/defaults';
import type {
  BusinessProfile,
  Customer,
  Invoice,
  InvoiceSettings,
  Product,
  ThemeMode,
} from '@/types/models';
import { readArray, readJSON, readString, writeJSON, writeString } from '@/storage/asyncStorage';

/* ------------------------------------------------------------------ business */

export async function getBusinessProfile(): Promise<BusinessProfile | null> {
  return readJSON<BusinessProfile | null>(STORAGE_KEYS.businessProfile, null);
}

export async function saveBusinessProfile(profile: BusinessProfile): Promise<boolean> {
  const result = await writeJSON(STORAGE_KEYS.businessProfile, profile);
  return result.ok;
}

/* ----------------------------------------------------------------- customers */

export async function getCustomers(): Promise<Customer[]> {
  return readArray<Customer>(STORAGE_KEYS.customers);
}

export async function saveCustomers(customers: Customer[]): Promise<boolean> {
  const result = await writeJSON(STORAGE_KEYS.customers, customers);
  return result.ok;
}

export async function saveCustomer(customer: Customer): Promise<Customer[]> {
  const customers = await getCustomers();
  const next = [customer, ...customers.filter((c) => c.id !== customer.id)];
  await saveCustomers(next);
  return next;
}

export async function updateCustomer(customer: Customer): Promise<Customer[]> {
  const customers = await getCustomers();
  const next = customers.map((c) => (c.id === customer.id ? customer : c));
  await saveCustomers(next);
  return next;
}

export async function deleteCustomer(customerId: string): Promise<Customer[]> {
  const customers = await getCustomers();
  const next = customers.filter((c) => c.id !== customerId);
  await saveCustomers(next);
  return next;
}

export async function getCustomerById(customerId: string): Promise<Customer | null> {
  const customers = await getCustomers();
  return customers.find((c) => c.id === customerId) ?? null;
}

/* ------------------------------------------------------------------ products */

export async function getProducts(): Promise<Product[]> {
  return readArray<Product>(STORAGE_KEYS.products);
}

export async function saveProducts(products: Product[]): Promise<boolean> {
  const result = await writeJSON(STORAGE_KEYS.products, products);
  return result.ok;
}

export async function saveProduct(product: Product): Promise<Product[]> {
  const products = await getProducts();
  const next = [product, ...products.filter((p) => p.id !== product.id)];
  await saveProducts(next);
  return next;
}

export async function updateProduct(product: Product): Promise<Product[]> {
  const products = await getProducts();
  const next = products.map((p) => (p.id === product.id ? product : p));
  await saveProducts(next);
  return next;
}

export async function deleteProduct(productId: string): Promise<Product[]> {
  const products = await getProducts();
  const next = products.filter((p) => p.id !== productId);
  await saveProducts(next);
  return next;
}

/* ------------------------------------------------------------------ invoices */

export async function getInvoices(): Promise<Invoice[]> {
  return readArray<Invoice>(STORAGE_KEYS.invoices);
}

export async function saveInvoices(invoices: Invoice[]): Promise<boolean> {
  const result = await writeJSON(STORAGE_KEYS.invoices, invoices);
  return result.ok;
}

export async function saveInvoice(invoice: Invoice): Promise<Invoice[]> {
  const invoices = await getInvoices();
  const next = [invoice, ...invoices.filter((i) => i.id !== invoice.id)];
  await saveInvoices(next);
  return next;
}

export async function updateInvoice(invoice: Invoice): Promise<Invoice[]> {
  const invoices = await getInvoices();
  const exists = invoices.some((i) => i.id === invoice.id);
  const next = exists
    ? invoices.map((i) => (i.id === invoice.id ? invoice : i))
    : [invoice, ...invoices];
  await saveInvoices(next);
  return next;
}

export async function deleteInvoice(invoiceId: string): Promise<Invoice[]> {
  const invoices = await getInvoices();
  const next = invoices.filter((i) => i.id !== invoiceId);
  await saveInvoices(next);
  return next;
}

export async function getInvoiceById(invoiceId: string): Promise<Invoice | null> {
  const invoices = await getInvoices();
  return invoices.find((i) => i.id === invoiceId) ?? null;
}

/* ------------------------------------------------------------------ settings */

export async function getInvoiceSettings(): Promise<InvoiceSettings> {
  const stored = await readJSON<Partial<InvoiceSettings>>(STORAGE_KEYS.invoiceSettings, {});
  // Merge over the defaults so a settings object written by an older build never
  // leaves a newly added option undefined.
  return { ...DEFAULT_INVOICE_SETTINGS, ...stored };
}

export async function saveInvoiceSettings(settings: InvoiceSettings): Promise<boolean> {
  const result = await writeJSON(STORAGE_KEYS.invoiceSettings, settings);
  return result.ok;
}

/* --------------------------------------------------------------------- theme */

export async function getThemeMode(): Promise<ThemeMode> {
  const stored = await readString(STORAGE_KEYS.themeMode);
  return stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system';
}

export async function saveThemeMode(mode: ThemeMode): Promise<boolean> {
  return writeString(STORAGE_KEYS.themeMode, mode);
}

/* -------------------------------------------------------------------- seeding */

export async function hasSeeded(): Promise<boolean> {
  return (await readString(STORAGE_KEYS.seeded)) === 'true';
}

export async function markSeeded(seeded: boolean): Promise<boolean> {
  return writeString(STORAGE_KEYS.seeded, seeded ? 'true' : 'false');
}

/** Wipe every record the app owns. Used by "Reset app data" in Settings. */
export async function clearAllData(): Promise<void> {
  await Promise.all([
    writeJSON(STORAGE_KEYS.customers, []),
    writeJSON(STORAGE_KEYS.products, []),
    writeJSON(STORAGE_KEYS.invoices, []),
    writeJSON(STORAGE_KEYS.businessProfile, null),
    writeJSON(STORAGE_KEYS.invoiceSettings, DEFAULT_INVOICE_SETTINGS),
  ]);
  await markSeeded(false);
}
