/**
 * Validation schemas.
 *
 * These back the React Hook Form resolvers on every form in the app. Messages are
 * written to be read by the person filling the form, not by a developer.
 *
 * Every field is typed as a string, because every field is backed by a text input.
 * Validating strings and coercing to numbers explicitly on submit keeps the form's
 * input and output types identical -- which is what React Hook Form's generics
 * expect -- and avoids fighting the user over half-typed values like "12." that a
 * coercing schema would collapse mid-keystroke.
 */

import { z } from 'zod';
import {
  isValidEmail,
  isValidGstin,
  isValidIfsc,
  isValidPan,
  isValidPhone,
  isValidPincode,
} from '@/utils/validators';

/** An optional field: blank is fine, but anything entered must be valid. */
function optional(check: (value: string) => boolean, message: string) {
  return z
    .string()
    .trim()
    .refine((value) => value === '' || check(value), message);
}

const optionalText = z.string().trim();
const optionalGstin = optional(isValidGstin, 'Enter a valid 15-character GSTIN, e.g. 33CWLPG9836K1ZZ');
const optionalPan = optional(isValidPan, 'Enter a valid PAN, e.g. CWLPG9836K');
const optionalPhone = optional(isValidPhone, 'Enter a valid 10-digit mobile number');
const optionalEmail = optional(isValidEmail, 'Enter a valid email address');
const optionalPincode = optional(isValidPincode, 'Enter a valid 6-digit pincode');
const optionalIfsc = optional(isValidIfsc, 'Enter a valid IFSC, e.g. CIUB0000538');

/** Parse a numeric string, treating blank as `fallback`. */
export function parseNumericInput(value: string | undefined, fallback = 0): number {
  if (value === undefined || value === null) return fallback;
  const trimmed = String(value).trim();
  if (trimmed === '') return fallback;
  const parsed = Number.parseFloat(trimmed.replace(/[^0-9.-]/g, ''));
  return Number.isFinite(parsed) ? parsed : fallback;
}

/** Blank string to undefined, for optional fields being written back to a model. */
export function blankToUndefined(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

/** A numeric text field with an allowed range. */
function numericField(options: { min?: number; max?: number; required?: boolean; label: string }) {
  const { min, max, required, label } = options;
  return z
    .string()
    .trim()
    .refine((value) => !required || value !== '', `${label} is required`)
    .refine(
      (value) => value === '' || Number.isFinite(Number.parseFloat(value)),
      'Enter a number',
    )
    .refine(
      (value) => value === '' || min === undefined || parseNumericInput(value) >= min,
      min === 0 ? `${label} cannot be negative` : `${label} must be at least ${min}`,
    )
    .refine(
      (value) => value === '' || max === undefined || parseNumericInput(value) <= max,
      `${label} cannot exceed ${max}`,
    );
}

export const businessProfileSchema = z.object({
  businessName: z.string().trim().min(1, 'Business name is required'),
  subtitle: optionalText,
  address: z.string().trim().min(1, 'Address is required'),
  city: optionalText,
  district: optionalText,
  state: optionalText,
  pincode: optionalPincode,
  phone: z.string().trim().refine(isValidPhone, 'Enter a valid 10-digit mobile number'),
  alternatePhone: optionalPhone,
  email: optionalEmail,
  gstin: optionalGstin,
  pan: optionalPan,
  bankAccountHolderName: optionalText,
  bankName: optionalText,
  bankAccountNumber: optional(
    (value) => /^[0-9]{5,20}$/.test(value),
    'Account number should be 5 to 20 digits',
  ),
  bankIfsc: optionalIfsc,
  bankBranch: optionalText,
});

export const customerSchema = z.object({
  name: z.string().trim().min(1, 'Customer name is required'),
  contactPerson: optionalText,
  phone: optionalPhone,
  email: optionalEmail,
  address: z.string().trim().min(1, 'Address is required'),
  city: optionalText,
  district: optionalText,
  state: optionalText,
  pincode: optionalPincode,
  gstin: optionalGstin,
  pan: optionalPan,
  placeOfSupply: optionalText,
});

export const productSchema = z.object({
  name: z.string().trim().min(1, 'Item name is required'),
  description: optionalText,
  unit: optionalText,
  defaultRate: numericField({ min: 0, label: 'Rate' }),
  hsnCode: optionalText,
  gstRate: numericField({ min: 0, max: 100, label: 'GST' }),
});

export const invoiceItemSchema = z
  .object({
    name: z.string().trim().min(1, 'Item name is required'),
    description: optionalText,
    calculationType: z.enum(['daily', 'quantity', 'manual']),
    fromDate: optionalText,
    toDate: optionalText,
    quantity: numericField({ min: 0, label: 'Quantity' }),
    rate: numericField({ min: 0, label: 'Rate' }),
    days: numericField({ min: 0, label: 'Days' }),
    unit: optionalText,
    manualAmount: numericField({ min: 0, label: 'Amount' }),
    discount: numericField({ min: 0, label: 'Discount' }),
    gstRate: numericField({ min: 0, max: 100, label: 'GST' }),
    remarks: optionalText,
  })
  .superRefine((value, ctx) => {
    if (value.calculationType === 'daily' && parseNumericInput(value.days) <= 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['days'],
        message: 'Set a date range, or enter the number of days',
      });
    }
    if (value.calculationType === 'manual' && parseNumericInput(value.manualAmount) <= 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['manualAmount'],
        message: 'Enter the amount for this item',
      });
    }
    if (value.calculationType !== 'manual' && parseNumericInput(value.quantity) <= 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['quantity'],
        message: 'Enter a quantity greater than zero',
      });
    }
    if (value.fromDate && value.toDate && value.toDate < value.fromDate) {
      ctx.addIssue({
        code: 'custom',
        path: ['toDate'],
        message: 'To date cannot be before the from date',
      });
    }
  });

export const invoiceDetailsSchema = z
  .object({
    invoiceNumber: z.string().trim().min(1, 'Invoice number is required'),
    invoiceDate: z.string().trim().min(1, 'Invoice date is required'),
    dueDate: optionalText,
    placeOfSupply: optionalText,
    notes: optionalText,
  })
  .superRefine((value, ctx) => {
    if (value.dueDate && value.dueDate < value.invoiceDate) {
      ctx.addIssue({
        code: 'custom',
        path: ['dueDate'],
        message: 'Due date cannot be before the invoice date',
      });
    }
  });

export const invoiceSettingsSchema = z.object({
  // Blank is allowed: the bill book numbers invoices plainly ("Bill No. 19"),
  // so the prefix is optional rather than required.
  invoicePrefix: z
    .string()
    .trim()
    .max(10, 'Keep the prefix under 10 characters')
    .refine((value) => value === '' || /^[A-Za-z0-9]+$/.test(value), 'Use letters and numbers only'),
  startingNumber: numericField({ min: 1, required: true, label: 'Starting number' }),
  numberPadding: numericField({ min: 1, max: 10, required: true, label: 'Padding' }),
  defaultGstRate: numericField({ min: 0, max: 100, required: true, label: 'GST' }),
  defaultPaymentTerms: optionalText,
  defaultPlaceOfSupply: optionalText,
});

export type BusinessProfileFormValues = z.infer<typeof businessProfileSchema>;
export type CustomerFormValues = z.infer<typeof customerSchema>;
export type ProductFormValues = z.infer<typeof productSchema>;
export type InvoiceItemFormValues = z.infer<typeof invoiceItemSchema>;
export type InvoiceDetailsFormValues = z.infer<typeof invoiceDetailsSchema>;
export type InvoiceSettingsFormValues = z.infer<typeof invoiceSettingsSchema>;

/**
 * Whole-invoice checks, run before a PDF is generated.
 * Returns human-readable problems rather than throwing.
 */
export function validateInvoiceForGeneration(input: {
  invoiceNumber?: string;
  invoiceDate?: string;
  customerId?: string;
  customerName?: string;
  itemCount: number;
}): string[] {
  const problems: string[] = [];
  if (!input.invoiceNumber?.trim()) problems.push('Invoice number is missing.');
  if (!input.invoiceDate?.trim()) problems.push('Invoice date is missing.');
  if (!input.customerId || !input.customerName?.trim()) problems.push('Select a customer.');
  if (input.itemCount < 1) problems.push('Add at least one item.');
  return problems;
}
