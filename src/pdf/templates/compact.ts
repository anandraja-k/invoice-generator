/**
 * Compact template.
 *
 * Built for long hire bills: smaller type, tighter rows and a single-line header,
 * so roughly half again as many items fit on each sheet. Same data, same totals,
 * just denser.
 */

import type { InvoiceRenderContext } from '@/pdf/types';
import { baseCss, colgroupHtml, SANS_STACK, type ColumnWidths } from '@/pdf/styles';
import { capacityForTemplate, paginateItems, type InvoicePage } from '@/pdf/paginate';
import { escapeHtml } from '@/pdf/helpers';
import { formatCurrency, formatIndianNumber } from '@/utils/money';
import { formatShortDate } from '@/utils/date';
import { numberToWords } from '@/utils/numberToWords';
import {
  formatBusinessAddressLines,
  formatPhoneLine,
  hasPrintableBankDetails,
} from '@/services/businessService';
import { formatCustomerAddressLines } from '@/services/customerService';

const PADDING_X = 26;
const PADDING_Y = 24;

// Fixed column widths in points, summing to exactly the printable table width
// -- 543pt: the page less its 26pt side padding.
// With `table-layout: fixed` these are authoritative rather than hints, so no
// column can be squeezed and no amount can be pushed off the page.
const WIDTHS: ColumnWidths = {
  sl: 20,
  particulars: 134,
  from: 48,
  to: 48,
  qty: 54,
  rate: 46,
  days: 36,
  amount: 80,
  remarks: 77,
};

function css(): string {
  return `
  ${baseCss({
    paddingX: PADDING_X,
    paddingY: PADDING_Y,
    fontSize: 8.5,
    fontFamily: SANS_STACK,
  })}

  /* Page is a flex column so the totals land on the foot of the sheet, not mid-page. */
  .page { display: flex; flex-direction: column; }
  .sheet-body { flex: 1 1 auto; min-height: 0; }
  .sheet-body > table { height: 100%; }
  .sheet-foot { flex: 0 0 auto; }
  .head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1.2px solid #000; padding-bottom: 5px; }
  .head-logo { width: 34px; height: 34px; object-fit: contain; margin-right: 7px; }
  .head-left { display: flex; align-items: flex-start; }
  .head-name { font-size: 12.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.3px; }
  .head-line { font-size: 8px; color: #333; }
  .head-right { text-align: right; }
  .head-title { font-size: 12px; font-weight: 700; letter-spacing: 2px; }
  .head-meta { font-size: 8px; }

  .parties { display: flex; gap: 12px; padding: 5px 0; border-bottom: 1.2px solid #000; }
  .party { flex: 1; }
  .party-label { font-size: 7.5px; text-transform: uppercase; letter-spacing: 0.5px; color: #555; }
  .party-name { font-size: 10px; font-weight: 700; }
  .party-line { font-size: 8px; }
  .kv { display: flex; justify-content: space-between; font-size: 8px; }
  .kv span:last-child { font-weight: 700; }

  .items { font-size: 8px; margin-top: 4px; table-layout: fixed; }
  .items th { background: #e8e8e8; border-bottom: 1px solid #000; border-right: 1px solid #bbb; font-size: 7.5px; text-transform: uppercase; text-align: center; padding: 3px 4px; white-space: nowrap; }
  .items td { border-right: 1px solid #bbb; border-bottom: 1px solid #eee; padding: 2.5px 4px; }
  /* Data rows keep their content height; the filler row takes the slack, so the
     column rules run the full depth of the item area. */
  .items tbody tr { height: 1px; }
  .items tr.filler { height: auto; }
  .items tr.filler td { border-bottom: none; }
  .items th:last-child, .items td:last-child { border-right: none; }
  .item-name { font-weight: 600; }
  .item-desc { font-size: 7.5px; color: #666; }
  .qty-cell { white-space: nowrap; }
  .unit { font-size: 7px; color: #666; }

  .lower { display: flex; gap: 12px; border-top: 1.2px solid #000; padding-top: 5px; margin-top: 4px; }
  .lower-left { flex: 1.35; font-size: 8px; }
  .lower-right { flex: 1; }
  .block-label { font-size: 7.5px; text-transform: uppercase; letter-spacing: 0.5px; color: #555; margin-top: 3px; }
  .words-value { font-weight: 700; font-style: italic; }

  .trow { display: flex; justify-content: space-between; font-size: 8.5px; padding: 1.5px 0; border-bottom: 1px solid #eee; }
  .trow.grand { border-top: 1.2px solid #000; border-bottom: none; font-size: 10.5px; font-weight: 700; padding: 3px 0; }

  .sign { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 8px; }
  .sign-for { font-size: 8.5px; font-weight: 700; }
  .sign-img { height: 28px; object-fit: contain; }
  .sign-gap { height: 26px; }
  .sign-label { font-size: 8px; border-top: 1px solid #000; padding-top: 1px; min-width: 110px; display: inline-block; text-align: center; }
  `;
}

function headHtml(ctx: InvoiceRenderContext, continued: boolean): string {
  const { business, invoice, settings, logoDataUri } = ctx;
  const logo =
    settings.showLogo && logoDataUri ? `<img class="head-logo" src="${logoDataUri}" alt=""/>` : '';

  if (continued) {
    return `<div class="head" style="padding-bottom:3px;">
      <div class="head-left"><div class="head-name" style="font-size:10px;">${escapeHtml(
        business.businessName,
      )}</div></div>
      <div class="head-right"><div class="head-meta">${escapeHtml(
        invoice.invoiceNumber,
      )} &middot; continued</div></div>
    </div>`;
  }

  return `
  <div class="head">
    <div class="head-left">
      ${logo}
      <div>
        <div class="head-name">${escapeHtml(business.businessName)}</div>
        ${business.subtitle ? `<div class="head-line">${escapeHtml(business.subtitle)}</div>` : ''}
        <div class="head-line">${formatBusinessAddressLines(business).map(escapeHtml).join(', ')}</div>
        <div class="head-line">${escapeHtml(formatPhoneLine(business))}${
          business.gstin ? ` &middot; GSTIN: ${escapeHtml(business.gstin)}` : ''
        }</div>
      </div>
    </div>
    <div class="head-right">
      <div class="head-title">INVOICE</div>
      <div class="head-meta">${escapeHtml(invoice.invoiceNumber)}</div>
      <div class="head-meta">${escapeHtml(formatShortDate(invoice.invoiceDate))}</div>
    </div>
  </div>`;
}

function partiesHtml(ctx: InvoiceRenderContext): string {
  const { invoice } = ctx;
  const customer = invoice.customerSnapshot;
  return `
  <div class="parties">
    <div class="party">
      <div class="party-label">Bill To</div>
      <div class="party-name">${escapeHtml(customer.name)}</div>
      ${formatCustomerAddressLines(customer)
        .map((line) => `<div class="party-line">${escapeHtml(line)}</div>`)
        .join('')}
      ${customer.gstin ? `<div class="party-line">GSTIN: ${escapeHtml(customer.gstin)}</div>` : ''}
    </div>
    <div class="party">
      <div class="party-label">Details</div>
      <div class="kv"><span>Bill No</span><span>${escapeHtml(invoice.invoiceNumber)}</span></div>
      <div class="kv"><span>Date</span><span>${escapeHtml(formatShortDate(invoice.invoiceDate))}</span></div>
      ${invoice.dueDate ? `<div class="kv"><span>Due</span><span>${escapeHtml(formatShortDate(invoice.dueDate))}</span></div>` : ''}
      ${invoice.placeOfSupply ? `<div class="kv"><span>Place of Supply</span><span>${escapeHtml(invoice.placeOfSupply)}</span></div>` : ''}
    </div>
  </div>`;
}

function tableHtml(page: InvoicePage, showRemarks: boolean): string {
  const rows = page.items
    .map((item, index) => {
      const qty = formatIndianNumber(item.quantity, item.quantity % 1 === 0 ? 0 : 2);
      return `
      <tr>
        <td class="center">${page.startSerial + index}</td>
        <td>
          <div class="item-name">${escapeHtml(item.name)}</div>
          ${item.description ? `<div class="item-desc">${escapeHtml(item.description)}</div>` : ''}
        </td>
        <td class="center nowrap">${escapeHtml(formatShortDate(item.fromDate))}</td>
        <td class="center nowrap">${escapeHtml(formatShortDate(item.toDate))}</td>
        <td class="num qty-cell">${qty}${
          item.unit ? ` <span class="unit">${escapeHtml(item.unit)}</span>` : ''
        }</td>
        <td class="num">${formatIndianNumber(item.rate)}</td>
        <td class="center">${item.calculationType === 'daily' ? escapeHtml(String(item.days ?? '')) : ''}</td>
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
        <th>Sl</th><th style="text-align:left">Particulars</th><th>From</th><th>To</th>
        <th>Qty</th><th>Rate</th><th>Days</th><th>Amount</th>
        ${showRemarks ? '<th>Remarks</th>' : ''}
      </tr>
    </thead>
    <tbody>${rows}${fillerRow(showRemarks)}</tbody>
  </table>`;
}

/** An empty row that carries the column rules down to the totals block. */
function fillerRow(showRemarks: boolean): string {
  return `<tr class="filler">${'<td>&nbsp;</td>'.repeat(showRemarks ? 9 : 8)}</tr>`;
}

function trow(label: string, amount: number): string {
  return `<div class="trow"><span>${escapeHtml(label)}</span><span>${escapeHtml(
    formatIndianNumber(amount),
  )}</span></div>`;
}

function lowerHtml(ctx: InvoiceRenderContext): string {
  const { invoice, business, settings } = ctx;

  const taxRows: string[] = [];
  if (invoice.cgstAmount > 0 || invoice.sgstAmount > 0) {
    taxRows.push(trow(`CGST ${formatIndianNumber(invoice.cgstRate, 0)}%`, invoice.cgstAmount));
    taxRows.push(trow(`SGST ${formatIndianNumber(invoice.sgstRate, 0)}%`, invoice.sgstAmount));
  }
  if (invoice.igstAmount > 0) {
    taxRows.push(trow(`IGST ${formatIndianNumber(invoice.igstRate, 0)}%`, invoice.igstAmount));
  }

  const bank =
    settings.showBankDetails && hasPrintableBankDetails(business)
      ? `<div class="block-label">Bank Details</div>
         <div>${escapeHtml(business.bankDetails!.accountHolderName)} &middot; ${escapeHtml(
           business.bankDetails!.bankName,
         )}</div>
         <div>A/c ${escapeHtml(business.bankDetails!.accountNumber)} &middot; IFSC ${escapeHtml(
           business.bankDetails!.ifsc,
         )}</div>`
      : '';

  const words = settings.showAmountInWords
    ? `<div class="block-label">Amount in Words</div>
       <div class="words-value">${escapeHtml(numberToWords(invoice.grandTotal))}</div>`
    : '';

  const notes = invoice.notes
    ? `<div class="block-label">Notes</div><div>${escapeHtml(invoice.notes)}</div>`
    : '';

  return `
  <div class="lower">
    <div class="lower-left">${words}${bank}${notes}</div>
    <div class="lower-right">
      ${trow('Subtotal', invoice.subtotal)}
      ${invoice.discount > 0 ? trow('Discount', -invoice.discount) : ''}
      ${invoice.discount > 0 ? trow('Taxable', invoice.taxableAmount) : ''}
      ${taxRows.join('')}
      ${invoice.roundOff !== 0 ? trow('Round Off', invoice.roundOff) : ''}
      <div class="trow grand"><span>Grand Total</span><span>${escapeHtml(
        formatCurrency(invoice.grandTotal),
      )}</span></div>
    </div>
  </div>`;
}

function signHtml(ctx: InvoiceRenderContext): string {
  if (!ctx.settings.showSignature) return '';
  const image = ctx.signatureDataUri
    ? `<img class="sign-img" src="${ctx.signatureDataUri}" alt=""/>`
    : '<div class="sign-gap"></div>';
  return `
  <div class="sign">
    <div style="font-size:7.5px;color:#666;">Certified that the particulars given above are true and correct.</div>
    <div style="text-align:center;">
      <div class="sign-for">For ${escapeHtml(ctx.business.businessName)}</div>
      ${image}
      <div class="sign-label">Authorised Signatory</div>
    </div>
  </div>`;
}

export function renderCompact(ctx: InvoiceRenderContext): string {
  const showRemarks = ctx.invoice.items.some((item) => Boolean(item.remarks?.trim()));
  const pages = paginateItems(ctx.invoice.items, capacityForTemplate('compact'));
  const pageCount = pages.length;

  const body = pages
    .map(
      (page) => `
      <section class="page">
        ${headHtml(ctx, !page.isFirst)}
        ${page.isFirst ? partiesHtml(ctx) : ''}
        <div class="sheet-body">${tableHtml(page, showRemarks)}</div>
        <div class="sheet-foot">${page.showTotals ? lowerHtml(ctx) + signHtml(ctx) : ''}</div>
        <div class="page-footer">
          <span>${escapeHtml(ctx.business.businessName)}</span>
          <span>Page ${page.index + 1} of ${pageCount}</span>
        </div>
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
