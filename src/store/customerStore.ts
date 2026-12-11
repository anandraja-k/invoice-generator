/** Customer records. */

import { create } from 'zustand';
import type { Customer } from '@/types/models';
import {
  deleteCustomer as deleteCustomerFromStorage,
  getCustomers,
  saveCustomer as saveCustomerToStorage,
  updateCustomer as updateCustomerInStorage,
} from '@/storage/storageService';
import { sortCustomers } from '@/services/customerService';

interface CustomerState {
  customers: Customer[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  addCustomer: (customer: Customer) => Promise<void>;
  editCustomer: (customer: Customer) => Promise<void>;
  removeCustomer: (customerId: string) => Promise<void>;
  getById: (customerId: string) => Customer | undefined;
  setAll: (customers: Customer[]) => void;
}

export const useCustomerStore = create<CustomerState>((set, get) => ({
  customers: [],
  hydrated: false,

  hydrate: async () => {
    const customers = await getCustomers();
    set({ customers: sortCustomers(customers), hydrated: true });
  },

  addCustomer: async (customer) => {
    const next = await saveCustomerToStorage(customer);
    set({ customers: sortCustomers(next) });
  },

  editCustomer: async (customer) => {
    const next = await updateCustomerInStorage(customer);
    set({ customers: sortCustomers(next) });
  },

  removeCustomer: async (customerId) => {
    const next = await deleteCustomerFromStorage(customerId);
    set({ customers: sortCustomers(next) });
  },

  getById: (customerId) => get().customers.find((customer) => customer.id === customerId),

  setAll: (customers) => set({ customers: sortCustomers(customers) }),
}));
