/**
 * Invoice settings and theme preference.
 *
 * Every store in this app follows the same shape: it holds the in-memory copy, writes
 * through to AsyncStorage on each change, and exposes a `hydrate` used once at startup.
 * Writing through keeps the device the source of truth without the UI ever awaiting a save.
 */

import { create } from 'zustand';
import type { InvoiceSettings, ThemeMode } from '@/types/models';
import { DEFAULT_INVOICE_SETTINGS } from '@/constants/defaults';
import {
  getInvoiceSettings,
  getThemeMode,
  saveInvoiceSettings,
  saveThemeMode,
} from '@/storage/storageService';

interface SettingsState {
  settings: InvoiceSettings;
  themeMode: ThemeMode;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  updateSettings: (patch: Partial<InvoiceSettings>) => Promise<void>;
  replaceSettings: (settings: InvoiceSettings) => Promise<void>;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: DEFAULT_INVOICE_SETTINGS,
  themeMode: 'system',
  hydrated: false,

  hydrate: async () => {
    const [settings, themeMode] = await Promise.all([getInvoiceSettings(), getThemeMode()]);
    set({ settings, themeMode, hydrated: true });
  },

  updateSettings: async (patch) => {
    const next = { ...get().settings, ...patch };
    set({ settings: next });
    await saveInvoiceSettings(next);
  },

  replaceSettings: async (settings) => {
    set({ settings });
    await saveInvoiceSettings(settings);
  },

  setThemeMode: async (mode) => {
    set({ themeMode: mode });
    await saveThemeMode(mode);
  },
}));
