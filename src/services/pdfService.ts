/**
 * PDF generation.
 *
 * expo-print renders the invoice HTML in a WebView and writes a PDF to the cache
 * directory under a random name. This module owns the whole pipeline: embed the
 * images, render at A4, then move the result somewhere durable under a filename the
 * supplier will recognise in their file manager or WhatsApp.
 */

import { Platform } from 'react-native';
import * as Print from 'expo-print';
import { StorageAccessFramework } from 'expo-file-system/legacy';
import { Directory, File, Paths } from 'expo-file-system';
import type { BusinessProfile, Invoice, InvoiceSettings } from '@/types/models';
import { buildInvoiceHtml } from '@/pdf/buildInvoiceHtml';
import { A4_HEIGHT_PT, A4_WIDTH_PT } from '@/pdf/styles';
import { PDF_DIRECTORY } from '@/constants/defaults';
import { toDataUri } from '@/services/imageService';
import { AppError, toAppError } from '@/services/errors';
import { sanitiseFilename } from '@/utils/validators';

export interface GeneratedPdf {
  uri: string;
  fileName: string;
  pageCount: number;
}

/** `Invoice_INV-0038_SAS_TRADERS.pdf` */
export function buildPdfFileName(invoice: Invoice): string {
  const number = sanitiseFilename(invoice.invoiceNumber, 'invoice');
  const customer = sanitiseFilename(invoice.customerSnapshot?.name ?? '', 'customer');
  return `Invoice_${number}_${customer}.pdf`;
}

function invoiceDirectory(): Directory {
  const dir = new Directory(Paths.document, PDF_DIRECTORY);
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

/** Render the invoice HTML, with logo and signature inlined as data URIs. */
export async function buildHtmlForInvoice(
  invoice: Invoice,
  business: BusinessProfile,
  settings: InvoiceSettings,
): Promise<string> {
  const [logoDataUri, signatureDataUri] = await Promise.all([
    settings.showLogo ? toDataUri(business.logoUri) : Promise.resolve(undefined),
    settings.showSignature ? toDataUri(business.signatureUri) : Promise.resolve(undefined),
  ]);

  return buildInvoiceHtml({ invoice, business, settings, logoDataUri, signatureDataUri });
}

/**
 * Produce a real A4 PDF and return where it landed.
 *
 * Page size is passed as explicit point dimensions rather than relying on
 * `@page { size: A4 }`, which expo-print does not honour. The iOS-only `margins`
 * option is zeroed so that iOS and Android produce the same geometry; all the
 * whitespace comes from padding inside the HTML.
 */
export async function generateInvoicePdf(
  invoice: Invoice,
  business: BusinessProfile | null,
  settings: InvoiceSettings,
): Promise<GeneratedPdf> {
  if (!business) {
    throw new AppError('Add your business profile before generating an invoice PDF.');
  }
  if (!invoice.items.length) {
    throw new AppError('This invoice has no items to print.');
  }

  try {
    const html = await buildHtmlForInvoice(invoice, business, settings);

    const { uri, numberOfPages } = await Print.printToFileAsync({
      html,
      width: A4_WIDTH_PT,
      height: A4_HEIGHT_PT,
      margins: { top: 0, right: 0, bottom: 0, left: 0 },
    });

    const fileName = buildPdfFileName(invoice);
    const destination = new File(invoiceDirectory(), fileName);

    // printToFileAsync writes to the cache with a random UUID name; move it so the
    // file persists and carries a name the supplier can recognise when sharing.
    const source = new File(uri);
    await source.move(destination, { overwrite: true });

    return { uri: destination.uri, fileName, pageCount: numberOfPages ?? 1 };
  } catch (error) {
    throw toAppError(
      error,
      'The PDF could not be created. Check that the invoice has a customer and at least one item.',
    );
  }
}

/** True when a previously generated PDF is still on disk. */
export function pdfExists(uri?: string | null): boolean {
  if (!uri) return false;
  try {
    return new File(uri).exists;
  } catch {
    return false;
  }
}

/** Reuse the stored PDF if it is still there, otherwise regenerate it. */
export async function ensureInvoicePdf(
  invoice: Invoice,
  business: BusinessProfile | null,
  settings: InvoiceSettings,
): Promise<GeneratedPdf> {
  if (invoice.pdfUri && pdfExists(invoice.pdfUri)) {
    return {
      uri: invoice.pdfUri,
      fileName: buildPdfFileName(invoice),
      pageCount: 1,
    };
  }
  return generateInvoicePdf(invoice, business, settings);
}

/** Delete a generated PDF. Never throws: losing the file is not worth an error dialog. */
export async function deleteInvoicePdf(uri?: string | null): Promise<void> {
  if (!uri) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch (error) {
    console.warn(`[pdf] Could not delete "${uri}": ${String(error)}`);
  }
}


export type DownloadOutcome =
  | { status: 'saved'; location: string; folderUri: string }
  | { status: 'cancelled' }
  | { status: 'unsupported' };

/** True when this platform can save a file to a folder the user picks. */
export function canDownloadToFolder(): boolean {
  return Platform.OS === 'android';
}

/**
 * Ask Android for write access to a folder, defaulting the picker to Documents.
 *
 * Note the OS refuses to grant access to the Downloads folder itself (and to the
 * storage root) from Android 11 on -- "To protect your privacy, choose another
 * folder" -- so the picker opens at Documents, where the grant is allowed.
 */
export async function requestDownloadFolder(): Promise<string | null> {
  const initial = StorageAccessFramework.getUriForDirectoryInRoot('Documents');
  const permission = await StorageAccessFramework.requestDirectoryPermissionsAsync(initial);
  return permission.granted ? permission.directoryUri : null;
}

/**
 * Save a copy of the PDF where the user can find it outside the app.
 *
 * `folderUri` is the previously granted folder; when it is missing or the grant has
 * since been revoked the picker is shown again. The folder that was actually used is
 * returned so the caller can remember it.
 *
 * iOS has no folder picker, so it reports `unsupported` and the caller falls back to
 * the share sheet, whose "Save to Files" does the same job.
 */
export async function downloadInvoicePdf(
  pdfUri: string,
  fileName: string,
  folderUri?: string,
): Promise<DownloadOutcome> {
  if (!canDownloadToFolder()) return { status: 'unsupported' };
  if (!pdfUri) throw new AppError('There is no PDF to save yet. Generate it first.');

  let folder = folderUri;
  if (!folder) {
    folder = (await requestDownloadFolder()) ?? undefined;
    if (!folder) return { status: 'cancelled' };
  }

  const base64 = await new File(pdfUri).base64();

  try {
    await writeInto(folder, fileName, base64);
    return { status: 'saved', location: describeFolder(folder), folderUri: folder };
  } catch (firstError) {
    // The remembered grant can be revoked, or the folder deleted. Ask once more
    // rather than reporting a failure the user cannot act on.
    console.warn(`[pdf] Saved folder unusable, asking again: ${String(firstError)}`);
    const reselected = await requestDownloadFolder();
    if (!reselected) return { status: 'cancelled' };

    try {
      await writeInto(reselected, fileName, base64);
      return { status: 'saved', location: describeFolder(reselected), folderUri: reselected };
    } catch (error) {
      throw toAppError(error, 'The PDF could not be saved to that folder.');
    }
  }
}

async function writeInto(folderUri: string, fileName: string, base64: string): Promise<string> {
  const target = await StorageAccessFramework.createFileAsync(
    folderUri,
    fileName.replace(/\.pdf$/i, ''),
    'application/pdf',
  );
  await StorageAccessFramework.writeAsStringAsync(target, base64, { encoding: 'base64' });
  return target;
}

/**
 * Turn a SAF tree URI into something worth showing a person, e.g. "Documents".
 *
 * A tree URI carries its document id after a second colon
 * (`content://…/tree/primary:Documents/Invoices`). Anything without that shape is not
 * a folder name we can trust, so it gets a neutral description rather than a stray
 * path segment like "tree".
 */
export function describeFolder(folderUri: string): string {
  const fallback = 'the chosen folder';
  try {
    const parts = decodeURIComponent(folderUri).split(':');
    if (parts.length < 3) return fallback;

    const name = parts[parts.length - 1]?.split('/').filter(Boolean).pop();
    return name && name.length <= 40 ? name : fallback;
  } catch {
    return fallback;
  }
}
