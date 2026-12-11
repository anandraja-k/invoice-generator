/**
 * Printing.
 *
 * The same HTML that produces the PDF is handed to the platform print dialog, so
 * what comes out of the printer matches what was shared, at A4.
 */

import * as Print from 'expo-print';
import type { BusinessProfile, Invoice, InvoiceSettings } from '@/types/models';
import { buildHtmlForInvoice } from '@/services/pdfService';
import { A4_HEIGHT_PT, A4_WIDTH_PT } from '@/pdf/styles';
import { AppError, describeError, toAppError } from '@/services/errors';

/** Open the OS print dialog for an invoice. */
export async function printInvoice(
  invoice: Invoice,
  business: BusinessProfile | null,
  settings: InvoiceSettings,
): Promise<void> {
  if (!business) {
    throw new AppError('Add your business profile before printing an invoice.');
  }

  try {
    const html = await buildHtmlForInvoice(invoice, business, settings);
    await Print.printAsync({ html, width: A4_WIDTH_PT, height: A4_HEIGHT_PT });
  } catch (error) {
    // Dismissing the print sheet surfaces as an error on iOS; that is not a failure.
    if (describeError(error).toLowerCase().includes('did not complete')) return;
    throw toAppError(error, 'Printing is not available right now.');
  }
}

/** Print an already-generated PDF file. */
export async function printPdfFile(uri: string): Promise<void> {
  if (!uri) throw new AppError('There is no PDF to print yet. Generate it first.');
  try {
    await Print.printAsync({ uri });
  } catch (error) {
    if (describeError(error).toLowerCase().includes('did not complete')) return;
    throw toAppError(error, 'Printing is not available right now.');
  }
}
