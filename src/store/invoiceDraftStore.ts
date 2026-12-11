/**
 * The invoice currently being built or edited.
 *
 * The multi-step builder and the line-item editor are separate screens, so the draft
 * lives here rather than in either screen's state. That also keeps navigation params
 * serialisable: the editor is told which line to edit by id, not handed a callback.
 *
 * Totals are recomputed on every mutation, so whatever the UI reads is always the
 * engine's answer rather than a stale copy.
 */

import { create } from 'zustand';
import type { Invoice, InvoiceItem, InvoiceTotals } from '@/types/models';
import { recalculateInvoice } from '@/services/invoiceCalculationService';
import { useSettingsStore } from '@/store/settingsStore';

interface DraftState {
  draft: Invoice | null;
  step: number;
  /** id of the line the editor is working on, or null when adding a new one. */
  editingItemId: string | null;
  /** True once the user has changed anything, used to warn before discarding. */
  dirty: boolean;

  start: (invoice: Invoice) => void;
  clear: () => void;
  patch: (patch: Partial<Invoice>) => void;
  setStep: (step: number) => void;
  upsertItem: (item: InvoiceItem) => void;
  removeItem: (itemId: string) => void;
  beginEditItem: (itemId: string | null) => void;
}

function roundOffEnabled(): boolean {
  return useSettingsStore.getState().settings.roundOffEnabled;
}

/**
 * Recompute the whole invoice so totals and line amounts never drift apart.
 * Each hire line's days come from its own dates, so totals follow the lines.
 */
function refresh(invoice: Invoice): Invoice {
  return recalculateInvoice(invoice, roundOffEnabled());
}

/** A zeroed money block, used before a draft exists. */
export const EMPTY_TOTALS: InvoiceTotals = {
  subtotal: 0,
  discount: 0,
  taxableAmount: 0,
  cgstRate: 0,
  cgstAmount: 0,
  sgstRate: 0,
  sgstAmount: 0,
  igstRate: 0,
  igstAmount: 0,
  totalTax: 0,
  roundOff: 0,
  grandTotal: 0,
};

export const useInvoiceDraftStore = create<DraftState>((set, get) => ({
  draft: null,
  step: 0,
  editingItemId: null,
  dirty: false,

  start: (invoice) => set({ draft: refresh(invoice), step: 0, editingItemId: null, dirty: false }),

  clear: () => set({ draft: null, step: 0, editingItemId: null, dirty: false }),

  patch: (patch) => {
    const current = get().draft;
    if (!current) return;
    set({ draft: refresh({ ...current, ...patch }), dirty: true });
  },

  setStep: (step) => set({ step: Math.max(0, step) }),

  upsertItem: (item) => {
    const current = get().draft;
    if (!current) return;
    const exists = current.items.some((existing) => existing.id === item.id);
    const items = exists
      ? current.items.map((existing) => (existing.id === item.id ? item : existing))
      : [...current.items, item];
    set({ draft: refresh({ ...current, items }), dirty: true });
  },

  removeItem: (itemId) => {
    const current = get().draft;
    if (!current) return;
    const items = current.items.filter((item) => item.id !== itemId);
    set({ draft: refresh({ ...current, items }), dirty: true });
  },

  beginEditItem: (itemId) => set({ editingItemId: itemId }),
}));
