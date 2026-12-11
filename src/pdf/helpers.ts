/** Small helpers shared by every PDF template. */

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/**
 * Escape text before it goes into the invoice HTML.
 *
 * Item names like `3'x2' Sheets` and customer names with an ampersand would
 * otherwise break the markup or silently disappear from the PDF.
 */
export function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (char) => ESCAPES[char] ?? char);
}

/** Escape text and turn newlines into <br>, for addresses and notes. */
export function escapeMultiline(value: unknown): string {
  return escapeHtml(value).replace(/\r?\n/g, '<br/>');
}

