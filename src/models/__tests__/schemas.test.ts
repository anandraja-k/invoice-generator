import {
  blankToUndefined,
  businessProfileSchema,
  customerSchema,
  invoiceDetailsSchema,
  invoiceItemSchema,
  invoiceSettingsSchema,
  parseNumericInput,
  productSchema,
  validateInvoiceForGeneration,
} from '@/models/schemas';

/** Collect issues as { field: message } so assertions read clearly. */
function issues(result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) {
  if (result.success) return {};
  const map: Record<string, string> = {};
  for (const issue of result.error?.issues ?? []) {
    const key = String(issue.path[0] ?? '');
    if (!map[key]) map[key] = issue.message;
  }
  return map;
}

const validCustomer = {
  name: 'TAMILARASAN CONTRACTOR',
  contactPerson: '',
  phone: '',
  email: '',
  address: '349, Middle Street, Thalavapalayam',
  city: '',
  district: 'Thanjavur',
  state: 'Tamil Nadu',
  pincode: '',
  gstin: '',
  pan: '',
  placeOfSupply: 'Thanjavur',
};

describe('parseNumericInput', () => {
  it('parses numbers and tolerates stray characters', () => {
    expect(parseNumericInput('1234.50')).toBe(1234.5);
    expect(parseNumericInput('₹1,370')).toBe(1370);
  });

  it('falls back for blank and unparseable input', () => {
    expect(parseNumericInput('')).toBe(0);
    expect(parseNumericInput(undefined, 18)).toBe(18);
    expect(parseNumericInput('abc', 5)).toBe(5);
  });
});

describe('blankToUndefined', () => {
  it('collapses blank strings so empty fields are not stored', () => {
    expect(blankToUndefined('  ')).toBeUndefined();
    expect(blankToUndefined(undefined)).toBeUndefined();
    expect(blankToUndefined(' Theni ')).toBe('Theni');
  });
});

describe('customerSchema', () => {
  it('accepts the sample customer', () => {
    expect(customerSchema.safeParse(validCustomer).success).toBe(true);
  });

  it('requires a name and an address', () => {
    const result = customerSchema.safeParse({ ...validCustomer, name: '', address: '' });
    expect(issues(result).name).toBe('Customer name is required');
    expect(issues(result).address).toBe('Address is required');
  });

  it('treats optional fields as optional when blank', () => {
    const result = customerSchema.safeParse({ ...validCustomer, gstin: '', phone: '', email: '' });
    expect(result.success).toBe(true);
  });

  it('rejects a bad GSTIN but accepts a real one', () => {
    expect(issues(customerSchema.safeParse({ ...validCustomer, gstin: '33KPFPS5276N1ZA' })).gstin).toContain(
      'valid 15-character GSTIN',
    );
    expect(customerSchema.safeParse({ ...validCustomer, gstin: '33KPFPS5276N1ZZ' }).success).toBe(true);
  });

  it('rejects a bad phone number but accepts a real one', () => {
    expect(issues(customerSchema.safeParse({ ...validCustomer, phone: '12345' })).phone).toContain(
      '10-digit mobile',
    );
    expect(customerSchema.safeParse({ ...validCustomer, phone: '9944113226' }).success).toBe(true);
  });

  it('rejects a bad pincode', () => {
    expect(issues(customerSchema.safeParse({ ...validCustomer, pincode: '12' })).pincode).toContain(
      '6-digit pincode',
    );
  });
});

describe('businessProfileSchema', () => {
  const valid = {
    businessName: 'MAGAMU VADAGAI NILAYAM',
    subtitle: 'Vadagai Nilayam',
    address: 'No.525, Mela Street, Sengipatti',
    city: '',
    district: '',
    state: '',
    pincode: '613402',
    phone: '7094371454',
    alternatePhone: '',
    email: '',
    gstin: '33CWLPG9836K1ZZ',
    pan: '',
    bankAccountHolderName: 'MAGAMU VADAGAI NILAYAM',
    bankName: 'City Union Bank',
    bankAccountNumber: '510909010175147',
    bankIfsc: 'CIUB0000538',
    bankBranch: '',
  };

  it('accepts the real business profile', () => {
    expect(businessProfileSchema.safeParse(valid).success).toBe(true);
  });

  it('requires name, address and phone', () => {
    const result = businessProfileSchema.safeParse({
      ...valid,
      businessName: '',
      address: '',
      phone: '',
    });
    expect(issues(result).businessName).toBe('Business name is required');
    expect(issues(result).address).toBe('Address is required');
    expect(issues(result).phone).toContain('10-digit mobile');
  });

  it('rejects a malformed IFSC and account number', () => {
    expect(issues(businessProfileSchema.safeParse({ ...valid, bankIfsc: 'CIUB1000476' })).bankIfsc).toContain(
      'valid IFSC',
    );
    expect(
      issues(businessProfileSchema.safeParse({ ...valid, bankAccountNumber: '12ab' })).bankAccountNumber,
    ).toContain('5 to 20 digits');
  });

  it('allows the bank block to be left empty entirely', () => {
    const result = businessProfileSchema.safeParse({
      ...valid,
      bankAccountHolderName: '',
      bankName: '',
      bankAccountNumber: '',
      bankIfsc: '',
      bankBranch: '',
    });
    expect(result.success).toBe(true);
  });
});

describe('productSchema', () => {
  const valid = { name: "3'x2' Sheets", description: '', unit: 'Nos', defaultRate: '1.75', hsnCode: '', gstRate: '18' };

  it('accepts a sample product', () => {
    expect(productSchema.safeParse(valid).success).toBe(true);
  });

  it('requires a name', () => {
    expect(issues(productSchema.safeParse({ ...valid, name: '' })).name).toBe('Item name is required');
  });

  it('rejects a negative rate and an out-of-range GST', () => {
    expect(issues(productSchema.safeParse({ ...valid, defaultRate: '-5' })).defaultRate).toContain(
      'cannot be negative',
    );
    expect(issues(productSchema.safeParse({ ...valid, gstRate: '120' })).gstRate).toContain(
      'cannot exceed 100',
    );
  });

  it('accepts the full 0 to 100 GST range at its edges', () => {
    expect(productSchema.safeParse({ ...valid, gstRate: '0' }).success).toBe(true);
    expect(productSchema.safeParse({ ...valid, gstRate: '100' }).success).toBe(true);
  });
});

describe('invoiceItemSchema', () => {
  const dailyItem = {
    name: "3'x2' Sheets",
    description: '',
    calculationType: 'daily' as const,
    fromDate: '2024-10-16',
    toDate: '2024-11-15',
    quantity: '1370',
    rate: '1.75',
    days: '31',
    unit: 'Nos',
    manualAmount: '',
    discount: '',
    gstRate: '',
    remarks: '',
  };

  it('accepts a complete rental line', () => {
    expect(invoiceItemSchema.safeParse(dailyItem).success).toBe(true);
  });

  it('requires a name', () => {
    expect(issues(invoiceItemSchema.safeParse({ ...dailyItem, name: '' })).name).toBe(
      'Item name is required',
    );
  });

  it('requires days on a daily line', () => {
    expect(issues(invoiceItemSchema.safeParse({ ...dailyItem, days: '0' })).days).toContain(
      'number of days',
    );
  });

  it('requires a quantity above zero unless the amount is typed manually', () => {
    expect(issues(invoiceItemSchema.safeParse({ ...dailyItem, quantity: '0' })).quantity).toContain(
      'greater than zero',
    );
    const manual = {
      ...dailyItem,
      calculationType: 'manual' as const,
      quantity: '0',
      manualAmount: '5000',
    };
    expect(invoiceItemSchema.safeParse(manual).success).toBe(true);
  });

  it('requires an amount on a manual line', () => {
    const manual = { ...dailyItem, calculationType: 'manual' as const, manualAmount: '' };
    expect(issues(invoiceItemSchema.safeParse(manual)).manualAmount).toContain('Enter the amount');
  });

  it('rejects an inverted date range', () => {
    const inverted = { ...dailyItem, fromDate: '2024-11-15', toDate: '2024-10-16' };
    expect(issues(invoiceItemSchema.safeParse(inverted)).toDate).toContain('cannot be before');
  });

  it('rejects negative quantities and rates', () => {
    expect(issues(invoiceItemSchema.safeParse({ ...dailyItem, rate: '-1' })).rate).toContain(
      'cannot be negative',
    );
  });
});

describe('invoiceDetailsSchema', () => {
  const valid = {
    invoiceNumber: 'INV-0038',
    invoiceDate: '2024-11-15',
    dueDate: '',
    placeOfSupply: 'Thanjavur',
    notes: '',
  };

  it('accepts valid details', () => {
    expect(invoiceDetailsSchema.safeParse(valid).success).toBe(true);
  });

  it('requires a number and a date', () => {
    const result = invoiceDetailsSchema.safeParse({ ...valid, invoiceNumber: '', invoiceDate: '' });
    expect(issues(result).invoiceNumber).toBe('Invoice number is required');
    expect(issues(result).invoiceDate).toBe('Invoice date is required');
  });

  it('rejects a due date before the invoice date', () => {
    const result = invoiceDetailsSchema.safeParse({ ...valid, dueDate: '2024-11-01' });
    expect(issues(result).dueDate).toContain('cannot be before');
  });
});

describe('invoiceSettingsSchema', () => {
  const valid = {
    invoicePrefix: 'INV',
    startingNumber: '1',
    numberPadding: '4',
    defaultGstRate: '18',
    defaultPaymentTerms: '',
    defaultPlaceOfSupply: '',
  };

  it('accepts sensible settings', () => {
    expect(invoiceSettingsSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects a prefix with punctuation or spaces', () => {
    expect(issues(invoiceSettingsSchema.safeParse({ ...valid, invoicePrefix: 'IN V' })).invoicePrefix).toContain(
      'letters and numbers only',
    );
  });

  it('rejects a zero starting number and an oversized padding', () => {
    expect(issues(invoiceSettingsSchema.safeParse({ ...valid, startingNumber: '0' })).startingNumber).toBeDefined();
    expect(issues(invoiceSettingsSchema.safeParse({ ...valid, numberPadding: '25' })).numberPadding).toBeDefined();
  });

  it('holds GST to the 0 to 100 range', () => {
    expect(issues(invoiceSettingsSchema.safeParse({ ...valid, defaultGstRate: '101' })).defaultGstRate).toContain(
      'cannot exceed 100',
    );
  });
});

describe('validateInvoiceForGeneration', () => {
  it('passes a complete invoice', () => {
    expect(
      validateInvoiceForGeneration({
        invoiceNumber: 'INV-0038',
        invoiceDate: '2024-11-15',
        customerId: 'cust_sas',
        customerName: 'TAMILARASAN CONTRACTOR',
        itemCount: 4,
      }),
    ).toEqual([]);
  });

  it('reports every missing piece at once rather than one at a time', () => {
    const problems = validateInvoiceForGeneration({ itemCount: 0 });
    expect(problems).toHaveLength(4);
    expect(problems).toContain('Select a customer.');
    expect(problems).toContain('Add at least one item.');
  });
});
