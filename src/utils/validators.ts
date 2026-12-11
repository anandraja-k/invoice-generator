/**
 * Field validators for Indian business identifiers.
 *
 * These are shared by the zod schemas and by the GST-type auto-detection, so they
 * live outside the schema file and stay dependency-free.
 */

import { STATE_CODES } from '@/constants/gst';

const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const PAN_PATTERN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const IFSC_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const PHONE_PATTERN = /^(\+91[- ]?)?[6-9]\d{9}$/;

const CHECKSUM_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** Strip spaces and upper-case, the way GSTINs are written on paper vs stored. */
export function normaliseGstin(value: string): string {
  return value.replace(/\s+/g, '').toUpperCase();
}

/**
 * The official GSTIN check digit: a mod-36 weighted sum over the first 14 characters,
 * alternating weights of 1 and 2, summing the quotient and remainder of each product.
 */
export function gstinChecksumChar(gstin: string): string | null {
  const value = normaliseGstin(gstin);
  if (value.length < 14) return null;
  let sum = 0;
  for (let i = 0; i < 14; i += 1) {
    const index = CHECKSUM_ALPHABET.indexOf(value[i] ?? '');
    if (index < 0) return null;
    const product = index * ((i % 2) + 1);
    sum += Math.floor(product / 36) + (product % 36);
  }
  return CHECKSUM_ALPHABET[(36 - (sum % 36)) % 36] ?? null;
}

/** Full GSTIN validation: format, a known state code, and the official checksum. */
export function isValidGstin(value?: string | null): boolean {
  if (!value) return false;
  const gstin = normaliseGstin(value);
  if (!GSTIN_PATTERN.test(gstin)) return false;
  if (!STATE_CODES[gstin.slice(0, 2)]) return false;
  return gstinChecksumChar(gstin) === gstin[14];
}

/** The two-digit state code embedded in a GSTIN, or null when absent/invalid. */
export function gstinStateCode(value?: string | null): string | null {
  if (!value) return null;
  const gstin = normaliseGstin(value);
  if (gstin.length < 2) return null;
  const code = gstin.slice(0, 2);
  return STATE_CODES[code] ? code : null;
}

/** The state name a GSTIN belongs to, or null. */
export function gstinStateName(value?: string | null): string | null {
  const code = gstinStateCode(value);
  return code ? (STATE_CODES[code] ?? null) : null;
}

export function isValidPan(value?: string | null): boolean {
  if (!value) return false;
  return PAN_PATTERN.test(value.replace(/\s+/g, '').toUpperCase());
}

export function isValidIfsc(value?: string | null): boolean {
  if (!value) return false;
  return IFSC_PATTERN.test(value.replace(/\s+/g, '').toUpperCase());
}

/** Accepts 10-digit Indian mobile numbers, with or without a +91 prefix. */
export function isValidPhone(value?: string | null): boolean {
  if (!value) return false;
  return PHONE_PATTERN.test(value.replace(/[()\s-]/g, '').replace(/^0+/, ''));
}

export function isValidEmail(value?: string | null): boolean {
  if (!value) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

export function isValidPincode(value?: string | null): boolean {
  if (!value) return false;
  return /^[1-9][0-9]{5}$/.test(value.trim());
}

/** Make a string safe to use as a filename. */
export function sanitiseFilename(value: string, fallback = 'file'): string {
  const cleaned = value
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/_{2,}/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned.length > 0 ? cleaned.slice(0, 80) : fallback;
}
