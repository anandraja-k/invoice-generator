/**
 * Sharing a generated PDF through whatever the device offers -- WhatsApp, Gmail,
 * Telegram, Drive and so on. The share sheet is the OS's, so the app does not need
 * to know which apps are installed.
 */

import * as Sharing from 'expo-sharing';
import { AppError, toAppError } from '@/services/errors';

export async function isSharingAvailable(): Promise<boolean> {
  try {
    return await Sharing.isAvailableAsync();
  } catch {
    return false;
  }
}

/**
 * Open the system share sheet for a PDF.
 *
 * A `file://` URI is required; expo-sharing cannot share a data URI.
 */
export async function sharePdf(fileUri: string, dialogTitle = 'Share invoice'): Promise<void> {
  if (!fileUri) throw new AppError('There is no PDF to share yet. Generate it first.');

  if (!(await isSharingAvailable())) {
    throw new AppError('Sharing is not available on this device.');
  }

  try {
    await Sharing.shareAsync(fileUri, {
      mimeType: 'application/pdf',
      dialogTitle,
      UTI: 'com.adobe.pdf',
    });
  } catch (error) {
    throw toAppError(error, 'The invoice could not be shared.');
  }
}
