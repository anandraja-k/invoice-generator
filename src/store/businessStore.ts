/** The single business profile this app issues invoices for. */

import { create } from 'zustand';
import type { BusinessProfile } from '@/types/models';
import { getBusinessProfile, saveBusinessProfile } from '@/storage/storageService';

interface BusinessState {
  profile: BusinessProfile | null;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  saveProfile: (profile: BusinessProfile) => Promise<void>;
  updateProfile: (patch: Partial<BusinessProfile>) => Promise<void>;
}

export const useBusinessStore = create<BusinessState>((set, get) => ({
  profile: null,
  hydrated: false,

  hydrate: async () => {
    const profile = await getBusinessProfile();
    set({ profile, hydrated: true });
  },

  saveProfile: async (profile) => {
    set({ profile });
    await saveBusinessProfile(profile);
  },

  updateProfile: async (patch) => {
    const current = get().profile;
    if (!current) return;
    const next = { ...current, ...patch };
    set({ profile: next });
    await saveBusinessProfile(next);
  },
}));
