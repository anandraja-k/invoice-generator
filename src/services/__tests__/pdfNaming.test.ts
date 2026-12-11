/**
 * Pure helpers from pdfService. The Expo-backed functions in that module need a
 * device, but the filename and folder-label logic is plain string work and is exactly
 * what a user sees, so it is worth pinning down.
 */
import { describeFolder } from '@/services/pdfService';

jest.mock('expo-print', () => ({}));
jest.mock('expo-file-system', () => ({ File: class {}, Directory: class {}, Paths: {} }));
jest.mock('expo-file-system/legacy', () => ({ StorageAccessFramework: {} }));
jest.mock('react-native', () => ({ Platform: { OS: 'android' } }));
jest.mock('@/services/imageService', () => ({ toDataUri: async () => undefined }));

describe('describeFolder', () => {
  it('names the folder a SAF tree URI points at', () => {
    expect(describeFolder('content://com.android.externalstorage.documents/tree/primary%3ADocuments')).toBe(
      'Documents',
    );
  });

  it('names a nested folder by its last segment', () => {
    expect(
      describeFolder('content://com.android.externalstorage.documents/tree/primary%3ADocuments%2FInvoices'),
    ).toBe('Invoices');
  });

  it('falls back rather than showing a raw URI', () => {
    expect(describeFolder('content://weird/tree/')).toBe('the chosen folder');
    expect(describeFolder('')).toBe('the chosen folder');
  });

  it('does not surface an absurdly long segment to the user', () => {
    const long = `content://x/tree/primary%3A${'a'.repeat(60)}`;
    expect(describeFolder(long)).toBe('the chosen folder');
  });
});
