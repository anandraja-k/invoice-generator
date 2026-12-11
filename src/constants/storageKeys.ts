/** AsyncStorage keys. Namespaced so the app never collides with other storage on the device. */
export const STORAGE_KEYS = {
  businessProfile: '@invoice_gen/businessProfile',
  customers: '@invoice_gen/customers',
  products: '@invoice_gen/products',
  invoices: '@invoice_gen/invoices',
  invoiceSettings: '@invoice_gen/invoiceSettings',
  themeMode: '@invoice_gen/themeMode',
  seeded: '@invoice_gen/seeded',
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];
