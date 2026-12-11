/**
 * Modern template.
 *
 * A cleaner, contemporary take: a navy header band, no outer frame, zebra-striped
 * rows and a boxed totals panel. Same data and same pagination rules as Classic —
 * only the presentation differs.
 */

import type { InvoiceRenderContext } from '@/pdf/types';
import { baseCss, colgroupHtml, SANS_STACK, type ColumnWidths } from '@/pdf/styles';
import { capacityForTemplate, paginateItems, type InvoicePage } from '@/pdf/paginate';
import { escapeHtml } from '@/pdf/helpers';
import { formatCurrency, formatIndianNumber } from '@/utils/money';
import { formatDisplayDate, formatShortDate } from '@/utils/date';
import { numberToWords } from '@/utils/numberToWords';
import {
  formatBusinessAddressLines,
  formatPhoneLine,
  hasPrintableBankDetails,
} from '@/services/businessService';
import { formatCustomerAddressLines } from '@/services/customerService';

const PADDING_X = 34;
const PADDING_Y = 30;
const NAVY = '#0F2B5B';

// Fixed column widths in points, summing to exactly the printable table width
// -- 495pt: the page less its 34pt side padding and the table's 16pt margins.
// With `table-layout: fixed` these are authoritative rather than hints, so no
// column can be squeezed and no amount can be pushed off the page.
const WIDTHS: ColumnWidths = {
  sl: 22,
  particulars: 100,
  from: 46,
  to: 46,
  qty: 54,
  rate: 44,
  days: 36,
  amount: 78,
  remarks: 69,
};

function css(): string {
  return `
  ${baseCss({
    paddingX: PADDING_X,
    paddingY: PADDING_Y,
    fontSize: 10,
    fontFamily: SANS_STACK,
  })}

  /* Page is a flex column so the totals panel settles at the foot of the sheet. */
  .page { display: flex; flex-direction: column; }
  .sheet-body { flex: 1 1 auto; min-height: 0; }
  .sheet-body > table { height: 100%; }
  .sheet-foot { flex: 0 0 auto; }
  .band { background: ${NAVY}; color: #fff; padding: 14px 16px; display: flex; justify-content: space-between; align-items: flex-start; }
  .band-left { display: flex; gap: 10px; align-items: flex-start; }
  .band-logo { width: 46px; height: 46px; object-fit: contain; background: #fff; border-radius: 6px; padding: 3px; }
  .band-name { font-size: 16px; font-weight: 700; letter-spacing: 0.4px; }
  .band-sub { font-size: 9.5px; opacity: 0.85; }
  .band-addr { font-size: 9px; opacity: 0.85; margin-top: 3px; }
  .band-right { text-align: right; }
  .band-title { font-size: 20px; font-weight: 300; letter-spacing: 4px; }
  .band-meta { font-size: 9.5px; opacity: 0.9; margin-top: 4px; }

  .strip { display: flex; gap: 14px; padding: 12px 16px 10px; }
  .strip-card { flex: 1; background: #F5F7FA; border-radius: 6px; padding: 8px 10px; }
  .strip-label { font-size: 8.5px; text-transform: uppercase; letter-spacing: 0.8px; color: ${NAVY}; font-weight: 700; }
  .strip-name { font-size: 12px; font-weight: 700; margin-top: 2px; }
  .strip-line { font-size: 9.5px; color: #333; }
  .kv { display: flex; justify-content: space-between; font-size: 9.5px; padding: 1px 0; }
  .kv span:last-child { font-weight: 700; }

  .items { font-size: 9.5px; margin: 0 16px; width: calc(100% - 32px); table-layout: fixed; }
  .items th {
    background: ${NAVY};
    color: #fff;
    font-size: 8.5px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    text-align: center;
    padding: 6px 5px;
    white-space: nowrap;
  }
  .items tbody tr:nth-child(even) { background: #F5F7FA; }
  .items td { border-bottom: 1px solid #e4e8ee; border-right: 1px solid #e4e8ee; }
  .items th { border-right: 1px solid rgba(255,255,255,0.18); }
  .items th:last-child, .items td:last-child { border-right: none; }
  /*
    Data rows keep their content height so the single auto-height filler takes all the
    slack, carrying the column rules down to the totals panel instead of leaving the
    lower half of the sheet blank.
  */
  .items tbody tr { height: 1px; }
  .items tr.filler { height: auto; background: transparent; }
  .items tr.filler td { border-bottom: none; }
  .item-name { font-weight: 600; }
  .item-desc { font-size: 8.5px; color: #666; }
  .qty-cell { white-space: nowrap; }
  .unit { font-size: 8px; color: #666; }

  .lower { display: flex; gap: 14px; padding: 12px 16px 0; }
  .lower-left { flex: 1.3; }
  .lower-right { flex: 1; }

  .panel { background: #F5F7FA; border-radius: 6px; padding: 9px 11px; }
  .panel-label { font-size: 8.5px; text-transform: uppercase; letter-spacing: 0.8px; color: ${NAVY}; font-weight: 700; margin-bottom: 3px; }
  .panel + .panel { margin-top: 8px; }

  .trow { display: flex; justify-content: space-between; font-size: 10px; padding: 3px 0; border-bottom: 1px solid #e4e8ee; }
  .trow.grand { border-bottom: none; background: ${NAVY}; color: #fff; font-size: 12px; font-weight: 700; padding: 7px 10px; margin: 6px -11px -9px; border-radius: 0 0 6px 6px; }

  .words-value { font-size: 9.5px; font-weight: 600; font-style: italic; }

  .sign { display: flex; justify-content: flex-end; padding: 16px 16px 0; text-align: center; }
  .sign-for { font-size: 9.5px; font-weight: 700; color: ${NAVY}; }
  .sign-img { height: 36px; object-fit: contain; }
  .sign-gap { height: 36px; }
  .sign-label { font-size: 9px; border-top: 1px solid #999; padding-top: 2px; min-width: 130px; display: inline-block; }
  `;
}

function bandHtml(ctx: InvoiceRenderContext, compact: boolean): string {
  const { business, invoice, settings, logoDataUri } = ctx;
  const logo =
    settings.showLogo && logoDataUri ? `<img class="band-logo" src="${logoDataUri}" alt=""/>` : '';
  const address = formatBusinessAddressLines(business).map(escapeHtml).join(' &middot; ');
  const phones = formatPhoneLine(business);

  if (compact) {
    return `<div class="band" style="padding:8px 16px;">
      <div class="band-left"><div><div class="band-name" style="font-size:13px;">${escapeHtml(
        business.businessName,
      )}</div></div></div>
      <div class="band-right"><div class="band-meta">${escapeHtml(
        invoice.invoiceNumber,
      )} &middot; continued</div></div>
    </div>`;
  }

  return `
  <div class="band">
    <div class="band-left">
      ${logo}
      <div>
        <div class="band-name">${escapeHtml(business.businessName)}</div>
        ${business.subtitle ? `<div class="band-sub">${escapeHtml(business.subtitle)}</div>` : ''}
        ${address ? `<div class="band-addr">${address}</div>` : ''}
        ${phones ? `<div class="band-addr">${escapeHtml(phones)}</div>` : ''}
        ${business.gstin ? `<div class="band-addr">GSTIN: ${escapeHtml(business.gstin)}</div>` : ''}
      </div>
    </div>
    <div class="band-right">
      <div class="band-title">INVOICE</div>
      <div class="band-meta">${escapeHtml(invoice.invoiceNumber)}</div>
      <div class="band-meta">${escapeHtml(formatDisplayDate(invoice.invoiceDate))}</div>
    </div>
  </div>`;
}

function stripHtml(ctx: InvoiceRenderContext): string {
  const { invoice } = ctx;
  const customer = invoice.customerSnapshot;
  const lines = formatCustomerAddressLines(customer)
    .map((line) => `<div class="strip-line">${escapeHtml(line)}</div>`)
    .join('');

  return `
  <div class="strip">
    <div class="strip-card">
      <div class="strip-label">Bill To</div>
      <div class="strip-name">${escapeHtml(customer.name)}</div>
      ${lines}
      ${customer.gstin ? `<div class="strip-line">GSTIN: ${escapeHtml(customer.gstin)}</div>` : ''}
    </div>
    <div class="strip-card">
      <div class="strip-label">Invoice Details</div>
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

/** An empty row that carries the column rules down to the totals panel. */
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
      ? `<div class="panel">
           <div class="panel-label">Bank Details</div>
           <div class="strip-line">${escapeHtml(business.bankDetails!.accountHolderName)}</div>
           <div class="strip-line">${escapeHtml(business.bankDetails!.bankName)}</div>
           <div class="strip-line">A/c No: ${escapeHtml(business.bankDetails!.accountNumber)}</div>
           <div class="strip-line">IFSC: ${escapeHtml(business.bankDetails!.ifsc)}</div>
         </div>`
      : '';

  const words = settings.showAmountInWords
    ? `<div class="panel">
         <div class="panel-label">Amount in Words</div>
         <div class="words-value">${escapeHtml(numberToWords(invoice.grandTotal))}</div>
       </div>`
    : '';

  const notes = invoice.notes
    ? `<div class="panel"><div class="panel-label">Notes</div><div class="strip-line">${escapeHtml(
        invoice.notes,
      )}</div></div>`
    : '';

  return `
  <div class="lower">
    <div class="lower-left">${words}${bank}${notes}</div>
    <div class="lower-right">
      <div class="panel">
        ${trow('Subtotal', invoice.subtotal)}
        ${invoice.discount > 0 ? trow('Discount', -invoice.discount) : ''}
        ${invoice.discount > 0 ? trow('Taxable', invoice.taxableAmount) : ''}
        ${taxRows.join('')}
        ${invoice.roundOff !== 0 ? trow('Round Off', invoice.roundOff) : ''}
        <div class="trow grand"><span>Grand Total</span><span>${escapeHtml(
          formatCurrency(invoice.grandTotal),
        )}</span></div>
      </div>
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
    <div>
      <div class="sign-for">For ${escapeHtml(ctx.business.businessName)}</div>
      ${image}
      <div class="sign-label">Authorised Signatory</div>
    </div>
  </div>`;
}

export function renderModern(ctx: InvoiceRenderContext): string {
  const showRemarks = ctx.invoice.items.some((item) => Boolean(item.remarks?.trim()));
  const pages = paginateItems(ctx.invoice.items, capacityForTemplate('modern'));
  const pageCount = pages.length;

  const body = pages
    .map(
      (page) => `
      <section class="page">
        ${bandHtml(ctx, !page.isFirst)}
        ${page.isFirst ? stripHtml(ctx) : '<div style="height:10px"></div>'}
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
