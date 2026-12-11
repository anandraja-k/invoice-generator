import { buildInvoiceHtml } from '@/pdf/buildInvoiceHtml';
import { buildSeedInvoice, SEED_BUSINESS, SEED_SETTINGS } from '@/models/seed';
import { recalculateInvoice } from '@/services/invoiceCalculationService';
import type { InvoiceItem, TemplateId } from '@/types/models';

const TEMPLATES: TemplateId[] = ['classic', 'modern', 'compact'];

function render(templateId: TemplateId, overrides: Partial<ReturnType<typeof buildSeedInvoice>> = {}) {
  const invoice = { ...buildSeedInvoice(), templateId, ...overrides };
  return buildInvoiceHtml({
    invoice,
    business: SEED_BUSINESS,
    settings: { ...SEED_SETTINGS, templateId },
  });
}

describe.each(TEMPLATES)('%s template', (templateId) => {
  const html = render(templateId);

  it('produces a complete HTML document', () => {
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('</html>');
  });

  it('sizes the page to A4 in points', () => {
    expect(html).toContain('595px 842px');
    expect(html).toContain('margin: 0');
  });

  it('prints the business identity and GSTIN', () => {
    expect(html).toContain('MAGAMU VADAGAI NILAYAM');
    expect(html).toContain('33CWLPG9836K1ZZ');
  });

  it('prints the customer and their GSTIN', () => {
    expect(html).toContain('TAMILARASAN CONTRACTOR');
    expect(html).toContain('33AHYPT2162M1ZL');
  });

  it('prints the invoice number and place of supply', () => {
    expect(html).toContain('19');
    expect(html).toContain('Thanjavur');
  });

  it('prints every line item with its computed amount', () => {
    expect(html).toContain('3 x 2');
    expect(html).toContain('ஜாக்கி');
    expect(html).toContain('ஸ்பேன்');
    expect(html).toContain('2,35,000.00');
    expect(html).toContain('1,12,800.00');
    expect(html).toContain('75,200.00');
  });

  it('does not print an invoice-wide hire period; dates live on each line', () => {
    expect(html).not.toContain('27/06/26 To 12/08/26');
  });

  it('prints the rental date range and day count on each line', () => {
    expect(html).toContain('27/06/26');
    expect(html).toContain('12/08/26');
    expect(html).toContain('>47<');
  });

  it('prints the tax breakdown and grand total', () => {
    expect(html).toContain('38,070.00');
    expect(html).toContain('CGST 9%');
    expect(html).toContain('SGST 9%');
    expect(html).toContain('4,99,140.00');
  });

  it('prints the amount in words', () => {
    expect(html).toContain('Rupees Four Lakh Ninety Nine Thousand One Hundred Forty Only');
  });

  it('prints the bank details', () => {
    expect(html).toContain('City Union Bank');
    expect(html).toContain('510909010175147');
    expect(html).toContain('CIUB0000538');
  });

  it('prints a signature block and a page footer', () => {
    expect(html).toContain('Authorised Signatory');
    expect(html).toContain('Page 1 of 1');
  });

  it('repeats the table header across pages', () => {
    expect(html).toContain('display: table-header-group');
  });
});

describe('escaping', () => {
  it('escapes characters that would otherwise break the markup', () => {
    const invoice = buildSeedInvoice();
    const html = buildInvoiceHtml({
      invoice: {
        ...invoice,
        items: invoice.items.map((item, index) =>
          index === 0 ? { ...item, name: `3'x2' Sheets & <b>props</b>` } : item,
        ),
      },
      business: SEED_BUSINESS,
      settings: SEED_SETTINGS,
    });
    expect(html).toContain('3&#39;x2&#39; Sheets &amp; &lt;b&gt;props&lt;/b&gt;');
    expect(html).not.toContain('<b>props</b>');
  });

  it('carries Tamil item names through unescaped so they can render', () => {
    const invoice = buildSeedInvoice();
    const html = buildInvoiceHtml({
      invoice: {
        ...invoice,
        items: invoice.items.map((item, index) =>
          index === 2 ? { ...item, name: 'ஸ்பேன்' } : item,
        ),
      },
      business: SEED_BUSINESS,
      settings: SEED_SETTINGS,
    });
    expect(html).toContain('ஸ்பேன்');
    // A Tamil-capable face must be named ahead of the Latin one, or it prints as boxes.
    expect(html).toContain('Noto Sans Tamil');
  });
});

describe('multi-page output', () => {
  const base = buildSeedInvoice();
  const many: InvoiceItem[] = Array.from({ length: 40 }, (_, index) => ({
    ...base.items[index % base.items.length]!,
    id: `bulk_${index}`,
    name: `Hire item ${index + 1}`,
  }));
  const invoice = recalculateInvoice({ ...base, items: many }, true);

  it.each(TEMPLATES)('paginates and numbers every page for %s', (templateId) => {
    const html = buildInvoiceHtml({
      invoice: { ...invoice, templateId },
      business: SEED_BUSINESS,
      settings: { ...SEED_SETTINGS, templateId },
    });

    const pageCount = (html.match(/class="page"/g) ?? []).length;
    expect(pageCount).toBeGreaterThan(1);

    // Every page is numbered against the same total.
    expect(html).toContain(`Page 1 of ${pageCount}`);
    expect(html).toContain(`Page ${pageCount} of ${pageCount}`);

    // The last item must survive to the PDF.
    expect(html).toContain('Hire item 40');

    // Totals appear exactly once, on the final page only.
    expect((html.match(/Authorised Signatory/g) ?? []).length).toBe(1);
  });
});

describe('optional sections', () => {
  it('omits the bank block, words and signature when the settings switch them off', () => {
    const invoice = buildSeedInvoice();
    const html = buildInvoiceHtml({
      invoice,
      business: SEED_BUSINESS,
      settings: {
        ...SEED_SETTINGS,
        showBankDetails: false,
        showAmountInWords: false,
        showSignature: false,
      },
    });
    expect(html).not.toContain('510909010175147');
    expect(html).not.toContain('Rupees Four Lakh');
    expect(html).not.toContain('Authorised Signatory');
  });

  it('embeds a logo only when one is supplied and enabled', () => {
    const invoice = buildSeedInvoice();
    const withLogo = buildInvoiceHtml({
      invoice,
      business: SEED_BUSINESS,
      settings: SEED_SETTINGS,
      logoDataUri: 'data:image/png;base64,AAAA',
    });
    expect(withLogo).toContain('data:image/png;base64,AAAA');

    const withoutLogo = buildInvoiceHtml({
      invoice,
      business: SEED_BUSINESS,
      settings: { ...SEED_SETTINGS, showLogo: false },
      logoDataUri: 'data:image/png;base64,AAAA',
    });
    expect(withoutLogo).not.toContain('data:image/png;base64,AAAA');
  });

  it('shows IGST instead of CGST/SGST for an inter-state invoice', () => {
    const base = buildSeedInvoice();
    const igst = recalculateInvoice({ ...base, gstType: 'IGST' }, true);
    const html = buildInvoiceHtml({ invoice: igst, business: SEED_BUSINESS, settings: SEED_SETTINGS });
    expect(html).toContain('IGST 18%');
    expect(html).not.toContain('CGST 9%');
  });

  it('renders an invoice with no items rather than failing', () => {
    const base = buildSeedInvoice();
    const empty = recalculateInvoice({ ...base, items: [] }, true);
    const html = buildInvoiceHtml({ invoice: empty, business: SEED_BUSINESS, settings: SEED_SETTINGS });
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('Page 1 of 1');
  });
});


describe('sheet layout', () => {
  // These guard the "half-drawn grid" defect: item rows bunched at the top, column
  // rules stopping under the last row, and the totals stranded mid-page.
  it.each(['classic', 'compact'] as TemplateId[])(
    '%s runs its column rules to the foot of the item area',
    (templateId) => {
      const html = render(templateId);
      expect(html).toContain('class="filler"');
      // Data rows are pinned to content height so only the filler takes the slack.
      expect(html).toContain('.items tbody tr { height: 1px; }');
      expect(html).toContain('.items tr.filler { height: auto; }');
    },
  );

  it.each(TEMPLATES)('%s settles its totals on the foot of the sheet', (templateId) => {
    const html = render(templateId);
    expect(html).toMatch(/\.(frame|page) \{[^}]*display: flex/);
    expect(html).toMatch(/(frame-body|sheet-body)[^}]*flex: 1 1 auto/);
  });

  it('keeps one filler row per page, never one per item', () => {
    const html = render('classic');
    expect((html.match(/class="filler"/g) ?? []).length).toBe(1);
  });
});


describe('template selection', () => {
  it('honours the current setting over the template an invoice was last printed with', () => {
    // Choosing Modern in Settings must change the next PDF of an existing invoice too,
    // otherwise old invoices would silently keep printing in the old template.
    const invoice = { ...buildSeedInvoice(), templateId: 'classic' as TemplateId };
    const html = buildInvoiceHtml({
      invoice,
      business: SEED_BUSINESS,
      settings: { ...SEED_SETTINGS, templateId: 'modern' },
    });
    expect(html).toContain('class="band"');
    expect(html).toContain('class="strip"');
  });

  it('falls back to the invoice template when settings carry none', () => {
    const invoice = { ...buildSeedInvoice(), templateId: 'compact' as TemplateId };
    const html = buildInvoiceHtml({
      invoice,
      business: SEED_BUSINESS,
      settings: { ...SEED_SETTINGS, templateId: undefined as never },
    });
    expect(html).toContain('class="head-line"');
  });
});
