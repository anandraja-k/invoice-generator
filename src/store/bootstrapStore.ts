/**
 * App startup state.
 *
 * Loading every store from disk is an app-level concern rather than any one
 * component's, so it lives in a store like everything else. That also means the
 * mounting component never has to hold the result in React state and flip it from
 * inside an effect, which would cascade renders on every launch.
 */

import { create } from 'zustand';
import { useBusinessStore } from '@/store/businessStore';
import { useCustomerStore } from '@/store/customerStore';
import { useProductStore } from '@/store/productStore';
import { useInvoiceStore } from '@/store/invoiceStore';
import { useSettingsStore } from '@/store/settingsStore';
import {
  clearAllData,
  hasSeeded,
  markSeeded,
  saveBusinessProfile,
  saveCustomers,
  saveInvoices,
  saveInvoiceSettings,
  saveProducts,
} from '@/storage/storageService';
import {
  buildSeedInvoice,
  SEED_BUSINESS,
  SEED_CUSTOMERS,
  SEED_PRODUCTS,
  SEED_SETTINGS,
} from '@/models/seed';
import { describeError } from '@/services/errors';

interface BootstrapState {
  ready: boolean;
  error: string | null;
  /** Guards against a second run when the root remounts. */
  started: boolean;
  run: () => Promise<void>;
  reseed: () => Promise<void>;
  resetAll: () => Promise<void>;
}

/** Write the sample MAGAMU VADAGAI NILAYAM records (Bill No 19). */
export async function writeSeedData(): Promise<void> {
  await Promise.all([
    saveBusinessProfile(SEED_BUSINESS),
    saveCustomers(SEED_CUSTOMERS),
    saveProducts(SEED_PRODUCTS),
    saveInvoices([buildSeedInvoice()]),
    saveInvoiceSettings(SEED_SETTINGS),
  ]);
  await markSeeded(true);
}

/** Pull every store's contents in from AsyncStorage. */
export async function hydrateAllStores(): Promise<void> {
  await Promise.all([
    useSettingsStore.getState().hydrate(),
    useBusinessStore.getState().hydrate(),
    useCustomerStore.getState().hydrate(),
    useProductStore.getState().hydrate(),
    useInvoiceStore.getState().hydrate(),
  ]);
}

export const useBootstrapStore = create<BootstrapState>((set, get) => ({
  ready: false,
  error: null,
  started: false,

  run: async () => {
    if (get().started) return;
    set({ started: true });

    try {
      // Seed only on the very first launch, so records the user deleted stay deleted.
      if (!(await hasSeeded())) {
        await writeSeedData();
      }
      await hydrateAllStores();
      set({ error: null });
    } catch (error) {
      // Never leave the app stuck on a splash screen: report and carry on with
      // whatever could be read.
      console.warn(`[bootstrap] ${describeError(error)}`);
      set({
        error: 'Some saved data could not be loaded. The app started with what it could read.',
      });
    } finally {
      set({ ready: true });
    }
  },

  reseed: async () => {
    await writeSeedData();
    await hydrateAllStores();
  },

  resetAll: async () => {
    await clearAllData();
    await hydrateAllStores();
  },
}));
