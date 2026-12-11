/**
 * Invoices.
 *
 * Beyond plain CRUD this store owns the rules that must hold wherever an invoice is
 * touched: totals are always recomputed before saving, so a stored invoice can never
 * disagree with its own line items, and numbering is always derived from the stored
 * set rather than a counter.
 */

import { create } from 'zustand';
import type { Invoice, InvoiceStatus } from '@/types/models';
import {
  deleteInvoice as deleteInvoiceFromStorage,
  getInvoices,
  saveInvoice as saveInvoiceToStorage,
  updateInvoice as updateInvoiceInStorage,
} from '@/storage/storageService';
import { recalculateInvoice } from '@/services/invoiceCalculationService';
import { sortInvoicesByDateDesc } from '@/services/invoiceQueryService';
import { generateInvoiceNumber } from '@/services/invoiceNumberService';
import { duplicateInvoice } from '@/models/factories';
import { deleteInvoicePdf } from '@/services/pdfService';
import { useSettingsStore } from '@/store/settingsStore';

interface InvoiceState {
  invoices: Invoice[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  saveInvoice: (invoice: Invoice) => Promise<Invoice>;
  removeInvoice: (invoiceId: string) => Promise<void>;
  duplicate: (invoiceId: string) => Promise<Invoice | null>;
  setStatus: (invoiceId: string, status: InvoiceStatus) => Promise<void>;
  attachPdf: (invoiceId: string, pdfUri: string) => Promise<void>;
  getById: (invoiceId: string) => Invoice | undefined;
  nextInvoiceNumber: (excludeInvoiceId?: string) => string;
  setAll: (invoices: Invoice[]) => void;
}

export const useInvoiceStore = create<InvoiceState>((set, get) => ({
  invoices: [],
  hydrated: false,

  hydrate: async () => {
    const invoices = await getInvoices();
    set({ invoices: sortInvoicesByDateDesc(invoices), hydrated: true });
  },

  /** Insert or update, recomputing totals first so stored money is always consistent. */
  saveInvoice: async (invoice) => {
    const roundOffEnabled = useSettingsStore.getState().settings.roundOffEnabled;
    const prepared: Invoice = {
      ...recalculateInvoice(invoice, roundOffEnabled),
      updatedAt: new Date().toISOString(),
    };

    const exists = get().invoices.some((existing) => existing.id === prepared.id);
    const next = exists
      ? await updateInvoiceInStorage(prepared)
      : await saveInvoiceToStorage(prepared);

    set({ invoices: sortInvoicesByDateDesc(next) });
    return prepared;
  },

  removeInvoice: async (invoiceId) => {
    const invoice = get().invoices.find((existing) => existing.id === invoiceId);
    // Remove the generated file too, so deleting an invoice does not leave orphan PDFs.
    if (invoice?.pdfUri) await deleteInvoicePdf(invoice.pdfUri);

    const next = await deleteInvoiceFromStorage(invoiceId);
    set({ invoices: sortInvoicesByDateDesc(next) });
  },

  duplicate: async (invoiceId) => {
    const source = get().invoices.find((invoice) => invoice.id === invoiceId);
    if (!source) return null;

    const invoiceNumber = get().nextInvoiceNumber();
    const copy = duplicateInvoice(source, invoiceNumber);
    return get().saveInvoice(copy);
  },

  setStatus: async (invoiceId, status) => {
    const invoice = get().invoices.find((existing) => existing.id === invoiceId);
    if (!invoice) return;
    await get().saveInvoice({ ...invoice, status });
  },

  attachPdf: async (invoiceId, pdfUri) => {
    const invoice = get().invoices.find((existing) => existing.id === invoiceId);
    if (!invoice) return;
    // Generating a PDF promotes a draft into an issued document.
    const status: InvoiceStatus = invoice.status === 'DRAFT' ? 'GENERATED' : invoice.status;
    await get().saveInvoice({ ...invoice, pdfUri, status });
  },

  getById: (invoiceId) => get().invoices.find((invoice) => invoice.id === invoiceId),

  nextInvoiceNumber: (excludeInvoiceId) =>
    generateInvoiceNumber(
      useSettingsStore.getState().settings,
      get().invoices,
      excludeInvoiceId,
    ),

  setAll: (invoices) => set({ invoices: sortInvoicesByDateDesc(invoices) }),
}));
