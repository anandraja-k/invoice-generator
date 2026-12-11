import type { GstType } from '@/types/models';

/** The standard GST slabs, plus "custom" handled separately in the UI. */
export const GST_RATE_OPTIONS = [0, 5, 12, 18, 28] as const;

export const GST_TYPE_LABELS: Record<GstType, string> = {
  CGST_SGST: 'CGST + SGST (Intra-state)',
  IGST: 'IGST (Inter-state)',
  NONE: 'No GST',
};

/**
 * GSTIN state codes. The first two digits of a GSTIN identify the state, which is
 * how the app decides between CGST+SGST and IGST.
 */
export const STATE_CODES: Record<string, string> = {
  '01': 'Jammu and Kashmir',
  '02': 'Himachal Pradesh',
  '03': 'Punjab',
  '04': 'Chandigarh',
  '05': 'Uttarakhand',
  '06': 'Haryana',
  '07': 'Delhi',
  '08': 'Rajasthan',
  '09': 'Uttar Pradesh',
  '10': 'Bihar',
  '11': 'Sikkim',
  '12': 'Arunachal Pradesh',
  '13': 'Nagaland',
  '14': 'Manipur',
  '15': 'Mizoram',
  '16': 'Tripura',
  '17': 'Meghalaya',
  '18': 'Assam',
  '19': 'West Bengal',
  '20': 'Jharkhand',
  '21': 'Odisha',
  '22': 'Chhattisgarh',
  '23': 'Madhya Pradesh',
  '24': 'Gujarat',
  '26': 'Dadra and Nagar Haveli and Daman and Diu',
  '27': 'Maharashtra',
  '28': 'Andhra Pradesh (Old)',
  '29': 'Karnataka',
  '30': 'Goa',
  '31': 'Lakshadweep',
  '32': 'Kerala',
  '33': 'Tamil Nadu',
  '34': 'Puducherry',
  '35': 'Andaman and Nicobar Islands',
  '36': 'Telangana',
  '37': 'Andhra Pradesh',
  '38': 'Ladakh',
  '97': 'Other Territory',
};

export const INDIAN_STATES: string[] = Array.from(new Set(Object.values(STATE_CODES))).sort();

/** Units offered when defining a product or an invoice line. */
export const UNIT_OPTIONS = [
  'Nos',
  'Pcs',
  'Set',
  'Kg',
  'Ton',
  'Sqft',
  'Sqm',
  'Rft',
  'Mtr',
  'Bag',
  'Day',
] as const;
