/** Product / hire-item records. */

import { create } from 'zustand';
import type { Product } from '@/types/models';
import {
  deleteProduct as deleteProductFromStorage,
  getProducts,
  saveProduct as saveProductToStorage,
  updateProduct as updateProductInStorage,
} from '@/storage/storageService';
import { sortProducts } from '@/services/productService';

interface ProductState {
  products: Product[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  addProduct: (product: Product) => Promise<void>;
  editProduct: (product: Product) => Promise<void>;
  removeProduct: (productId: string) => Promise<void>;
  getById: (productId: string) => Product | undefined;
  setAll: (products: Product[]) => void;
}

export const useProductStore = create<ProductState>((set, get) => ({
  products: [],
  hydrated: false,

  hydrate: async () => {
    const products = await getProducts();
    set({ products: sortProducts(products), hydrated: true });
  },

  addProduct: async (product) => {
    const next = await saveProductToStorage(product);
    set({ products: sortProducts(next) });
  },

  editProduct: async (product) => {
    const next = await updateProductInStorage(product);
    set({ products: sortProducts(next) });
  },

  removeProduct: async (productId) => {
    const next = await deleteProductFromStorage(productId);
    set({ products: sortProducts(next) });
  },

  getById: (productId) => get().products.find((product) => product.id === productId),

  setAll: (products) => set({ products: sortProducts(products) }),
}));
