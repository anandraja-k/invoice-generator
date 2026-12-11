/**
 * Customer domain logic that sits above raw storage: searching, sorting and the
 * address formatting shared by the customer cards and the printed invoice.
 */

import type { Customer } from '@/types/models';

/** Sort alphabetically, case-insensitively. */
export function sortCustomers(customers: Customer[]): Customer[] {
  return [...customers].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
  );
}

/** Free-text search across the fields someone would actually search by. */
export function searchCustomers(customers: Customer[], query: string): Customer[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return customers;
  return customers.filter((customer) =>
    [
      customer.name,
      customer.contactPerson,
      customer.phone,
      customer.email,
      customer.gstin,
      customer.city,
      customer.district,
      customer.placeOfSupply,
    ]
      .filter(Boolean)
      .some((field) => String(field).toLowerCase().includes(needle)),
  );
}

/** The address as displayed on a card: a short one-liner. */
export function formatCustomerSubtitle(customer: Customer): string {
  return [customer.address, customer.district ?? customer.city]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join(', ');
}

/** The multi-line address block printed on the invoice. */
export function formatCustomerAddressLines(customer: Customer): string[] {
  const lines: string[] = [];
  if (customer.address?.trim()) lines.push(customer.address.trim());

  const locality = [customer.city, customer.district]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    // A city and district with the same name would otherwise print twice.
    .filter((part, index, all) => all.indexOf(part) === index)
    .join(', ');
  if (locality) lines.push(locality);

  const region = [customer.state, customer.pincode]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join(' - ');
  if (region) lines.push(region);

  return lines;
}
