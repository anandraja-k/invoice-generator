/** Business-profile helpers shared by the settings screen and the PDF templates. */

import type { BusinessProfile } from '@/types/models';

/** The multi-line address block printed in the invoice header. */
export function formatBusinessAddressLines(profile: BusinessProfile): string[] {
  const lines: string[] = [];
  if (profile.address?.trim()) lines.push(profile.address.trim());

  const region = [profile.city, profile.district]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .filter((part, index, all) => all.indexOf(part) === index)
    .join(', ');

  const withPin = [region, profile.pincode?.trim()].filter(Boolean).join(' - ');
  if (withPin) lines.push(withPin);
  if (profile.state?.trim()) lines.push(profile.state.trim());

  return lines;
}

/** "CELL: +91 99441 13226 / 7373844422" as printed on the original bill. */
export function formatPhoneLine(profile: BusinessProfile): string {
  const numbers = [profile.phone, profile.alternatePhone]
    .map((value) => value?.trim())
    .filter((value): value is string => Boolean(value));
  return numbers.join(' / ');
}

/** Whether there is enough of a profile to raise an invoice at all. */
export function isBusinessProfileComplete(profile: BusinessProfile | null): boolean {
  if (!profile) return false;
  return Boolean(profile.businessName?.trim() && profile.address?.trim() && profile.phone?.trim());
}

/** Whether the bank block has enough filled in to be worth printing. */
export function hasPrintableBankDetails(profile: BusinessProfile | null): boolean {
  const bank = profile?.bankDetails;
  if (!bank) return false;
  return Boolean(bank.bankName?.trim() && bank.accountNumber?.trim());
}
