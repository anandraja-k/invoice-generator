import type { BusinessProfile, Invoice, InvoiceSettings } from '@/types/models';

/**
 * Everything a template needs to render.
 *
 * Images arrive as base64 data URIs, never as file:// paths: iOS's WKWebView
 * silently renders local asset URLs blank, which would drop the logo from the PDF.
 */
export interface InvoiceRenderContext {
  invoice: Invoice;
  business: BusinessProfile;
  settings: InvoiceSettings;
  logoDataUri?: string;
  signatureDataUri?: string;
}
