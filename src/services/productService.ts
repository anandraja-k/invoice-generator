/** Product domain logic above raw storage. */

import type { Product } from '@/types/models';

export function sortProducts(products: Product[]): Product[] {
  return [...products].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
  );
}

export function searchProducts(products: Product[], query: string): Product[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return products;
  return products.filter((product) =>
    [product.name, product.description, product.hsnCode, product.unit]
      .filter(Boolean)
      .some((field) => String(field).toLowerCase().includes(needle)),
  );
}
