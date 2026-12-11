/**
 * Identifier generation.
 *
 * `crypto.randomUUID` is not reliably present on Hermes, so this falls back to a
 * timestamp-plus-entropy scheme that is unique enough for device-local records.
 */

let counter = 0;

export function generateId(prefix = 'id'): string {
  const globalCrypto = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (typeof globalCrypto?.randomUUID === 'function') {
    return `${prefix}_${globalCrypto.randomUUID()}`;
  }
  counter = (counter + 1) % 100000;
  const time = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${time}${counter.toString(36)}${rand}`;
}
