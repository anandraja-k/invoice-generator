import {
  calculateDashboardStats,
  suggestNextPeriod,
  filterInvoices,
  searchInvoices,
  sortInvoicesByDateDesc,
} from '@/services/invoiceQueryService';
import { todayISO } from '@/utils/date';
import type { Invoice, InvoiceStatus } from '@/types/models';

function invoice(overrides: Partial<Invoice> & { id: string }): Invoice {
  return {
    invoiceNumber: 'INV-0001',
    invoiceDate: '2024-11-15',
    customerId: 'cust_1',
    customerSnapshot: { id: 'cust_1', name: 'TAMILARASAN CONTRACTOR', address: 'Thalavapalayam' },
    items: [],
    gstType: 'CGST_SGST',
    gstRate: 18,
    subtotal: 0,
    discount: 0,
    taxableAmount: 0,
    cgstRate: 9,
    cgstAmount: 0,
    sgstRate: 9,
    sgstAmount: 0,
    igstRate: 0,
    igstAmount: 0,
    roundOff: 0,
    grandTotal: 1000,
    status: 'GENERATED' as InvoiceStatus,
    createdAt: '2024-11-15T10:00:00.000Z',
    updatedAt: '2024-11-15T10:00:00.000Z',
    ...overrides,
  };
}

const INVOICES: Invoice[] = [
  invoice({ id: 'a', invoiceNumber: 'INV-0038', grandTotal: 299133, status: 'PAID' }),
  invoice({
    id: 'b',
    invoiceNumber: 'INV-0039',
    grandTotal: 5000,
    status: 'PENDING',
    invoiceDate: '2024-12-01',
    customerId: 'cust_2',
    customerSnapshot: {
      id: 'cust_2',
      name: 'RAJ BUILDERS',
      address: 'Madurai',
      phone: '9876543210',
      gstin: '33AAAAA0000A1Z5',
    },
  }),
  invoice({ id: 'c', invoiceNumber: 'INV-0040', grandTotal: 750, status: 'DRAFT' }),
  invoice({ id: 'd', invoiceNumber: 'INV-0041', grandTotal: 99999, status: 'CANCELLED' }),
];

describe('searchInvoices', () => {
  it('matches on invoice number', () => {
    expect(searchInvoices(INVOICES, '0038').map((i) => i.id)).toEqual(['a']);
  });

  it('matches on customer name, case-insensitively', () => {
    expect(searchInvoices(INVOICES, 'raj builders').map((i) => i.id)).toEqual(['b']);
  });

  it('matches on phone and GSTIN', () => {
    expect(searchInvoices(INVOICES, '9876543210').map((i) => i.id)).toEqual(['b']);
    expect(searchInvoices(INVOICES, '33AAAAA0000A1Z5').map((i) => i.id)).toEqual(['b']);
  });

  it('returns everything for an empty query', () => {
    expect(searchInvoices(INVOICES, '  ')).toHaveLength(4);
  });

  it('returns nothing when there is no match', () => {
    expect(searchInvoices(INVOICES, 'zzz')).toHaveLength(0);
  });
});

describe('filterInvoices', () => {
  it('filters by status', () => {
    expect(filterInvoices(INVOICES, { statuses: ['PAID', 'PENDING'] }).map((i) => i.id)).toEqual([
      'a',
      'b',
    ]);
  });

  it('filters by customer', () => {
    expect(filterInvoices(INVOICES, { customerId: 'cust_2' }).map((i) => i.id)).toEqual(['b']);
  });

  it('filters by an inclusive date range', () => {
    expect(
      filterInvoices(INVOICES, { fromDate: '2024-12-01', toDate: '2024-12-31' }).map((i) => i.id),
    ).toEqual(['b']);
  });

  it('filters by amount range', () => {
    expect(filterInvoices(INVOICES, { minAmount: 1000, maxAmount: 100000 }).map((i) => i.id)).toEqual(
      ['b', 'd'],
    );
  });

  it('combines filters', () => {
    expect(
      filterInvoices(INVOICES, { query: 'INV-00', statuses: ['DRAFT'] }).map((i) => i.id),
    ).toEqual(['c']);
  });

  it('applies nothing when no filters are given', () => {
    expect(filterInvoices(INVOICES, {})).toHaveLength(4);
  });
});

describe('sortInvoicesByDateDesc', () => {
  it('puts the newest invoice first', () => {
    expect(sortInvoicesByDateDesc(INVOICES)[0]?.id).toBe('b');
  });

  it('does not mutate the input', () => {
    const copy = [...INVOICES];
    sortInvoicesByDateDesc(INVOICES);
    expect(INVOICES).toEqual(copy);
  });
});

describe('calculateDashboardStats', () => {
  const stats = calculateDashboardStats(INVOICES);

  it('counts every invoice, including drafts and cancellations', () => {
    expect(stats.totalInvoices).toBe(4);
    expect(stats.draftCount).toBe(1);
  });

  it('excludes drafts and cancellations from sales', () => {
    // Only the PAID 299133 and the PENDING 5000 count as sales.
    expect(stats.totalSales).toBe(304133);
  });

  it('splits paid from outstanding', () => {
    expect(stats.paidAmount).toBe(299133);
    expect(stats.pendingAmount).toBe(5000);
  });

  it('counts invoices raised this month', () => {
    const current = [invoice({ id: 'now', invoiceDate: todayISO() })];
    expect(calculateDashboardStats(current).thisMonthInvoices).toBe(1);
  });

  it('returns zeroes for an empty list', () => {
    const empty = calculateDashboardStats([]);
    expect(empty.totalInvoices).toBe(0);
    expect(empty.totalSales).toBe(0);
    expect(empty.pendingAmount).toBe(0);
  });
});


describe('suggestNextPeriod', () => {
  const TODAY = '2026-08-12';

  function withPeriod(id: string, customerId: string, from: string, to: string, status = 'GENERATED') {
    return invoice({
      id,
      customerId,
      status: status as never,
      items: [
        {
          id: `${id}_1`,
          name: 'Sheet',
          calculationType: 'daily',
          quantity: 1,
          rate: 1,
          amount: 0,
          fromDate: from,
          toDate: to,
        },
      ],
    });
  }

  it('offers today for a customer with no history', () => {
    expect(suggestNextPeriod([], 'cust_1', TODAY)).toEqual({
      periodFrom: TODAY,
      periodTo: TODAY,
    });
  });

  it('continues the day after the previous period ended', () => {
    // Hire is continuous: the last bill ran to 26/06, so the next starts 27/06.
    const invoices = [withPeriod('a', 'cust_1', '2026-05-27', '2026-06-26')];
    expect(suggestNextPeriod(invoices, 'cust_1', TODAY)).toEqual({
      periodFrom: '2026-06-27',
      periodTo: TODAY,
    });
  });

  it('uses the latest period, not merely the last one entered', () => {
    const invoices = [
      withPeriod('a', 'cust_1', '2026-05-27', '2026-06-26'),
      withPeriod('b', 'cust_1', '2026-03-01', '2026-03-31'),
    ];
    expect(suggestNextPeriod(invoices, 'cust_1', TODAY).periodFrom).toBe('2026-06-27');
  });

  it('ignores other customers', () => {
    const invoices = [withPeriod('a', 'cust_2', '2026-05-27', '2026-06-26')];
    expect(suggestNextPeriod(invoices, 'cust_1', TODAY).periodFrom).toBe(TODAY);
  });

  it('ignores cancelled invoices, which covered no days', () => {
    const invoices = [withPeriod('a', 'cust_1', '2026-05-27', '2026-06-26', 'CANCELLED')];
    expect(suggestNextPeriod(invoices, 'cust_1', TODAY).periodFrom).toBe(TODAY);
  });

  it('never proposes a backwards range when the last period ends in the future', () => {
    const invoices = [withPeriod('a', 'cust_1', '2026-08-01', '2026-09-30')];
    const result = suggestNextPeriod(invoices, 'cust_1', TODAY);
    expect(result.periodFrom).toBe('2026-10-01');
    expect(result.periodTo).toBe('2026-10-01');
  });

  it('uses the latest hire line To date across an invoice\'s items', () => {
    const base = withPeriod('a', 'cust_1', '2026-05-27', '2026-06-10');
    const invoices = [
      {
        ...base,
        items: [
          ...base.items,
          { ...base.items[0]!, id: 'a_2', fromDate: '2026-05-27', toDate: '2026-06-26' },
        ],
      },
    ];
    expect(suggestNextPeriod(invoices, 'cust_1', TODAY).periodFrom).toBe('2026-06-27');
  });

  it('falls back to the legacy invoice-wide period on older invoices', () => {
    const invoices = [
      invoice({ id: 'old', customerId: 'cust_1', periodFrom: '2026-05-27', periodTo: '2026-06-26' }),
    ];
    expect(suggestNextPeriod(invoices, 'cust_1', TODAY).periodFrom).toBe('2026-06-27');
  });
});
