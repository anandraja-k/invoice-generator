/**
 * Picking and persisting the business logo and signature.
 *
 * Images picked from the gallery live in a cache the OS may clear, so they are copied
 * into the app's document directory. They are only turned into base64 at PDF render
 * time: holding a full-resolution data URI in state or in AsyncStorage would bloat
 * memory and slow every save.
 */

import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { AppError, toAppError } from '@/services/errors';
import { generateId } from '@/utils/id';

const IMAGE_DIR = 'branding';

function brandingDirectory(): Directory {
  const dir = new Directory(Paths.document, IMAGE_DIR);
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

/**
 * Let the user pick an image, then copy it somewhere durable.
 * Returns null when the picker was dismissed.
 */
export async function pickAndStoreImage(kind: 'logo' | 'signature'): Promise<string | null> {
  try {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      throw new AppError(
        'Photo access is needed to choose an image. You can enable it in your device settings.',
      );
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      // A signature is wide and short; a logo is square.
      aspect: kind === 'signature' ? [3, 1] : [1, 1],
      // Keep the file small: a huge image inlined as a data URI can hang the print engine.
      quality: 0.8,
    });

    if (result.canceled) return null;

    const asset = result.assets[0];
    if (!asset?.uri) throw new AppError('That image could not be read. Try another one.');

    const extension = guessExtension(asset.uri, asset.mimeType);
    const destination = new File(brandingDirectory(), `${kind}_${generateId('img')}.${extension}`);
    await new File(asset.uri).copy(destination, { overwrite: true });

    return destination.uri;
  } catch (error) {
    throw toAppError(error, 'Could not add that image.');
  }
}

function guessExtension(uri: string, mimeType?: string | null): string {
  if (mimeType?.includes('png')) return 'png';
  if (mimeType?.includes('jpeg') || mimeType?.includes('jpg')) return 'jpg';
  const match = /\.([a-zA-Z0-9]+)(?:\?|$)/.exec(uri);
  const extension = match?.[1]?.toLowerCase();
  return extension === 'png' || extension === 'jpg' || extension === 'jpeg' ? extension : 'png';
}

/**
 * Read a stored image back as a data URI for embedding in the invoice HTML.
 *
 * Returns undefined rather than throwing when the file is gone: a missing logo should
 * cost you the logo, not the whole invoice.
 */
export async function toDataUri(uri?: string | null): Promise<string | undefined> {
  if (!uri) return undefined;
  if (uri.startsWith('data:')) return uri;
  try {
    const file = new File(uri);
    if (!file.exists) return undefined;
    const base64 = await file.base64();
    const mime = file.extension.toLowerCase().includes('png') ? 'image/png' : 'image/jpeg';
    return `data:${mime};base64,${base64}`;
  } catch (error) {
    console.warn(`[image] Could not embed "${uri}": ${String(error)}`);
    return undefined;
  }
}

/** Remove a stored branding image. Failure is not worth reporting to the user. */
export async function deleteStoredImage(uri?: string | null): Promise<void> {
  if (!uri || uri.startsWith('data:')) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch (error) {
    console.warn(`[image] Could not delete "${uri}": ${String(error)}`);
  }
}
