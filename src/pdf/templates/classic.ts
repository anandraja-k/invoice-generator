/**
 * Classic template.
 *
 * A deliberately traditional, fully bordered layout that mirrors the supplier's
 * existing paper bill: centred business header, a ruled item grid, the totals
 * stacked at the right, bank details bottom-left and the signatory bottom-right.
 * The point is that the supplier's customers recognise the document.
 */

import type { InvoiceRenderContext } from '@/pdf/types';
import { baseCss, colgroupHtml, SERIF_STACK, type ColumnWidths } from '@/pdf/styles';
import { capacityForTemplate, paginateItems, type InvoicePage } from '@/pdf/paginate';
import { escapeHtml } from '@/pdf/helpers';
import { formatCurrency, formatIndianNumber } from '@/utils/money';
import { formatShortDate, formatDisplayDate } from '@/utils/date';
import { numberToWords } from '@/utils/numberToWords';
import { formatBusinessAddressLines, formatPhoneLine, hasPrintableBankDetails } from '@/services/businessService';
import { formatCustomerAddressLines } from '@/services/customerService';

const PADDING_X = 30;
const PADDING_Y = 28;

// Fixed column widths in points, summing to exactly the printable table width
// -- 532pt: the page less its 30pt side padding and the 1.4pt frame border.
// With `table-layout: fixed` these are authoritative rather than hints, so no
// column can be squeezed and no amount can be pushed off the page.
const WIDTHS: ColumnWidths = {
  sl: 26,
  particulars: 119,
  from: 50,
  to: 50,
  qty: 56,
  rate: 46,
  days: 38,
  amount: 80,
  remarks: 67,
};

function css(): string {
  return `
  ${baseCss({ paddingX: PADDING_X, paddingY: PADDING_Y, fontSize: 10, fontFamily: SERIF_STACK })}

  /*
    The sheet is a flex column: header and footer blocks keep their natural height
    and the item area absorbs whatever is left, so the totals always sit on the
    bottom rule of the box rather than floating in the middle of an empty page.
  */
  .frame {
    border: 1.4px solid #000;
    height: 100%;
    display: flex;
    flex-direction: column;
  }
  .frame-head, .frame-foot { flex: 0 0 auto; }
  .frame-body { flex: 1 1 auto; display: block; min-height: 0; }
  /* Stretching the table lets its final, empty row carry the column rules down. */
  .frame-body > table { height: 100%; }

  .biz-head { text-align: center; padding: 10px 12px 8px; border-bottom: 1.4px solid #000; position: relative; }
  .biz-logo { position: absolute; left: 12px; top: 10px; width: 58px; height: 58px; object-fit: contain; }
  .biz-name { font-size: 20px; font-weight: 700; letter-spacing: 0.6px; text-transform: uppercase; }
  .biz-sub { font-size: 10.5px; font-style: italic; margin-top: 1px; }
  .biz-addr { font-size: 10px; margin-top: 3px; }
  .biz-contact { font-size: 10px; margin-top: 2px; }
  .biz-gst { font-size: 10px; font-weight: 700; margin-top: 2px; }

  .doc-title {
    text-align: center;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 3px;
    padding: 3px 0;
    border-bottom: 1.4px solid #000;
    background: #f0f0f0;
  }

  .parties { display: flex; border-bottom: 1.4px solid #000; }
  .party-left { width: 58%; padding: 7px 10px; border-right: 1.4px solid #000; }
  .party-right { width: 42%; padding: 7px 10px; }
  .party-label { font-size: 9px; text-transform: uppercase; letter-spacing: 0.6px; color: #444; }
  .party-name { font-size: 12px; font-weight: 700; margin-top: 1px; }
  .party-line { font-size: 10px; }
  .meta-row { display: flex; justify-content: space-between; font-size: 10px; padding: 1px 0; }
  .meta-row span:first-child { color: #444; }
  .meta-row span:last-child { font-weight: 700; }

  .items { font-size: 9.5px; table-layout: fixed; }
  /*
    Data rows are pinned to their content height (the 1px is a floor, not a cap), so
    a stretched table dumps all of its slack into the single auto-height filler row
    instead of inflating every line.
  */
  .items tbody tr { height: 1px; }
  .items tr.filler { height: auto; }
  .items tr.filler td { border-bottom: none; }
  .items th {
    border-bottom: 1.4px solid #000;
    border-right: 1px solid #000;
    background: #ececec;
    font-size: 9px;
    text-transform: uppercase;
    letter-spacing: 0.3px;
    text-align: center;
    white-space: nowrap;
  }
  .items td { border-right: 1px solid #000; border-bottom: 1px solid #c8c8c8; }
  .items th:last-child, .items td:last-child { border-right: none; }
  .item-name { font-weight: 600; }
  .item-desc { font-size: 8.5px; color: #555; }
  .qty-cell { white-space: nowrap; }
  .unit { font-size: 8px; color: #555; }

  .continued { font-size: 9px; font-style: italic; color: #555; padding: 3px 10px; }

  .totals-block { border-top: 1.4px solid #000; display: flex; }
  .totals-left { width: 58%; border-right: 1.4px solid #000; padding: 7px 10px; }
  .totals-right { width: 42%; padding: 0; }

  .total-row { display: flex; justify-content: space-between; padding: 3px 10px; font-size: 10px; border-bottom: 1px solid #ddd; }
  .total-row.grand {
    border-top: 1.4px solid #000;
    border-bottom: none;
    background: #ececec;
    font-size: 12px;
    font-weight: 700;
    padding: 5px 10px;
  }

  .words { font-size: 9.5px; padding-top: 2px; }
  .words .label { font-size: 9px; color: #444; text-transform: uppercase; letter-spacing: 0.5px; }
  .words .value { font-weight: 700; font-style: italic; }

  .bank { margin-top: 6px; font-size: 9.5px; }
  .bank .label { font-size: 9px; color: #444; text-transform: uppercase; letter-spacing: 0.5px; }

  .sign-area { border-top: 1.4px solid #000; display: flex; }
  .sign-left { width: 58%; padding: 6px 10px; border-right: 1.4px solid #000; font-size: 9px; color: #444; }
  .sign-right { width: 42%; padding: 6px 10px; text-align: center; }
  .sign-for { font-size: 10px; font-weight: 700; text-transform: uppercase; }
  .sign-img { height: 38px; object-fit: contain; margin: 2px 0; }
  .sign-gap { height: 38px; }
  .sign-label { font-size: 9.5px; border-top: 1px solid #000; display: inline-block; padding-top: 2px; min-width: 130px; }
  `;
}

function headerHtml(ctx: InvoiceRenderContext): string {
  const { business, settings, logoDataUri } = ctx;
  const logo =
    settings.showLogo && logoDataUri
      ? `<img class="biz-logo" src="${logoDataUri}" alt=""/>`
      : '';
  const addressLines = formatBusinessAddressLines(business)
    .map((line) => escapeHtml(line))
    .join('<br/>');
  const phones = formatPhoneLine(business);

  return `
  <div class="biz-head">
    ${logo}
    <div class="biz-name">${escapeHtml(business.businessName)}</div>
    ${business.subtitle ? `<div class="biz-sub">(${escapeHtml(business.subtitle)})</div>` : ''}
    ${addressLines ? `<div class="biz-addr">${addressLines}</div>` : ''}
    ${phones ? `<div class="biz-contact">CELL: ${escapeHtml(phones)}</div>` : ''}
    ${business.gstin ? `<div class="biz-gst">GST No: ${escapeHtml(business.gstin)}</div>` : ''}
  </div>
  <div class="doc-title">INVOICE</div>`;
}

function partiesHtml(ctx: InvoiceRenderContext): string {
  const { invoice } = ctx;
  const customer = invoice.customerSnapshot;
  const addressLines = formatCustomerAddressLines(customer)
    .map((line) => `<div class="party-line">${escapeHtml(line)}</div>`)
    .join('');

  return `
  <div class="parties">
    <div class="party-left">
      <div class="party-label">To</div>
      <div class="party-name">${escapeHtml(customer.name)}</div>
      ${addressLines}
      ${customer.gstin ? `<div class="party-line"><strong>GSTIN:</strong> ${escapeHtml(customer.gstin)}</div>` : ''}
      ${customer.phone ? `<div class="party-line"><strong>Phone:</strong> ${escapeHtml(customer.phone)}</div>` : ''}
    </div>
    <div class="party-right">
      ${invoice.placeOfSupply ? metaRow('Place of Supply', invoice.placeOfSupply) : ''}
      ${metaRow('Bill No', invoice.invoiceNumber)}
      ${metaRow('Invoice Date', formatShortDate(invoice.invoiceDate))}
      ${invoice.dueDate ? metaRow('Due Date', formatShortDate(invoice.dueDate)) : ''}
    </div>
  </div>`;
}

function metaRow(label: string, value: string): string {
  return `<div class="meta-row"><span>${escapeHtml(label)}</span><span>${escapeHtml(value)}</span></div>`;
}

function itemsTableHtml(page: InvoicePage, showRemarks: boolean): string {
  const rows = page.items
    .map((item, index) => {
      const serial = page.startSerial + index;
      const qty = formatIndianNumber(item.quantity, item.quantity % 1 === 0 ? 0 : 2);
      const unit = item.unit ? ` <span class="unit">${escapeHtml(item.unit)}</span>` : '';
      const isDaily = item.calculationType === 'daily';
      return `
      <tr>
        <td class="center">${serial}</td>
        <td>
          <div class="item-name">${escapeHtml(item.name)}</div>
          ${item.description ? `<div class="item-desc">${escapeHtml(item.description)}</div>` : ''}
        </td>
        <td class="center nowrap">${escapeHtml(formatShortDate(item.fromDate))}</td>
        <td class="center nowrap">${escapeHtml(formatShortDate(item.toDate))}</td>
        <td class="num qty-cell">${qty}${unit}</td>
        <td class="num">${formatIndianNumber(item.rate)}</td>
        <td class="center">${isDaily ? escapeHtml(String(item.days ?? '')) : ''}</td>
        <td class="num">${formatIndianNumber(item.amount)}</td>
        ${showRemarks ? `<td>${escapeHtml(item.remarks ?? '')}</td>` : ''}
      </tr>`;
    })
    .join('');

  return `
  <table class="items">
    ${colgroupHtml(WIDTHS, showRemarks)}
    <thead>
      <tr>
        <th>Sl</th>
        <th>Particulars</th>
        <th>From</th>
        <th>To</th>
        <th>Qty</th>
        <th>Rate</th>
        <th>Days</th>
        <th>Amount</th>
        ${showRemarks ? '<th>Remarks</th>' : ''}
      </tr>
    </thead>
    <tbody>${rows}${fillerRow(showRemarks)}</tbody>
  </table>`;
}

/**
 * An empty row that soaks up the remaining height of the sheet.
 *
 * Without it the column rules stop under the last item and the rest of the page is
 * a blank box -- the ruled lines of a bill book run the full depth of the item area,
 * and a half-drawn grid reads as an unfinished document.
 */
function fillerRow(showRemarks: boolean): string {
  const cells = showRemarks ? 9 : 8;
  return `<tr class="filler">${'<td>&nbsp;</td>'.repeat(cells)}</tr>`;
}

function totalsHtml(ctx: InvoiceRenderContext): string {
  const { invoice, business, settings } = ctx;

  const taxRows: string[] = [];
  if (invoice.cgstAmount > 0 || invoice.sgstAmount > 0) {
    taxRows.push(totalRow(`CGST ${formatIndianNumber(invoice.cgstRate, 0)}%`, invoice.cgstAmount));
    taxRows.push(totalRow(`SGST ${formatIndianNumber(invoice.sgstRate, 0)}%`, invoice.sgstAmount));
  }
  if (invoice.igstAmount > 0) {
    taxRows.push(totalRow(`IGST ${formatIndianNumber(invoice.igstRate, 0)}%`, invoice.igstAmount));
  }

  const bank =
    settings.showBankDetails && hasPrintableBankDetails(business)
      ? `
      <div class="bank">
        <div class="label">Bank Details</div>
        <div>A/c Name: ${escapeHtml(business.bankDetails!.accountHolderName)}</div>
        <div>${escapeHtml(business.bankDetails!.bankName)}</div>
        <div>A/c No: ${escapeHtml(business.bankDetails!.accountNumber)}</div>
        <div>IFSC: ${escapeHtml(business.bankDetails!.ifsc)}${
          business.bankDetails!.branch ? ` &nbsp; Branch: ${escapeHtml(business.bankDetails!.branch)}` : ''
        }</div>
      </div>`
      : '';

  const words = settings.showAmountInWords
    ? `<div class="words">
         <div class="label">Amount in Words</div>
         <div class="value">${escapeHtml(numberToWords(invoice.grandTotal))}</div>
       </div>`
    : '';

  const notes = invoice.notes
    ? `<div class="bank"><div class="label">Notes</div><div>${escapeHtml(invoice.notes)}</div></div>`
    : '';

  return `
  <div class="totals-block">
    <div class="totals-left">
      ${words}
      ${bank}
      ${notes}
    </div>
    <div class="totals-right">
      ${totalRow('Total Amount', invoice.subtotal)}
      ${invoice.discount > 0 ? totalRow('Discount', -invoice.discount) : ''}
      ${invoice.discount > 0 ? totalRow('Taxable Amount', invoice.taxableAmount) : ''}
      ${taxRows.join('')}
      ${invoice.roundOff !== 0 ? totalRow('Round Off', invoice.roundOff) : ''}
      <div class="total-row grand"><span>Grand Total</span><span>${escapeHtml(
        formatCurrency(invoice.grandTotal),
      )}</span></div>
    </div>
  </div>`;
}

function totalRow(label: string, amount: number): string {
  return `<div class="total-row"><span>${escapeHtml(label)}</span><span>${escapeHtml(
    formatIndianNumber(amount),
  )}</span></div>`;
}

function signatureHtml(ctx: InvoiceRenderContext): string {
  const { business, settings, signatureDataUri } = ctx;
  if (!settings.showSignature) return '';

  const image = signatureDataUri
    ? `<img class="sign-img" src="${signatureDataUri}" alt=""/>`
    : '<div class="sign-gap"></div>';

  return `
  <div class="sign-area">
    <div class="sign-left">
      Certified that the particulars given above are true and correct.
    </div>
    <div class="sign-right">
      <div class="sign-for">For ${escapeHtml(business.businessName)}</div>
      ${image}
      <div class="sign-label">Authorised Signatory</div>
    </div>
  </div>`;
}

function pageFooter(ctx: InvoiceRenderContext, page: InvoicePage, pageCount: number): string {
  return `
  <div class="page-footer">
    <span>${escapeHtml(ctx.business.businessName)}</span>
    <span>Page ${page.index + 1} of ${pageCount}</span>
  </div>`;
}

function continuationHeader(ctx: InvoiceRenderContext): string {
  const { business, invoice } = ctx;
  return `
  <div class="biz-head" style="padding:6px 12px;">
    <div class="biz-name" style="font-size:14px;">${escapeHtml(business.businessName)}</div>
    <div class="biz-addr">Invoice ${escapeHtml(invoice.invoiceNumber)} &middot; ${escapeHtml(
      formatDisplayDate(invoice.invoiceDate),
    )} &middot; ${escapeHtml(invoice.customerSnapshot.name)}</div>
  </div>
  <div class="continued">Item table continued</div>`;
}

export function renderClassic(ctx: InvoiceRenderContext): string {
  const showRemarks = ctx.invoice.items.some((item) => Boolean(item.remarks?.trim()));
  const pages = paginateItems(ctx.invoice.items, capacityForTemplate('classic'));
  const pageCount = pages.length;

  const body = pages
    .map(
      (page) => `
      <section class="page">
        <div class="frame">
          <div class="frame-head">
            ${page.isFirst ? headerHtml(ctx) + partiesHtml(ctx) : continuationHeader(ctx)}
          </div>
          <div class="frame-body">${itemsTableHtml(page, showRemarks)}</div>
          <div class="frame-foot">
            ${page.showTotals ? totalsHtml(ctx) + signatureHtml(ctx) : ''}
          </div>
        </div>
        ${pageFooter(ctx, page, pageCount)}
      </section>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=595"/>
<title>${escapeHtml(ctx.invoice.invoiceNumber)}</title>
<style>${css()}</style>
</head>
<body>${body}</body>
</html>`;
}
