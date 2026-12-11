/**
 * Shared print CSS.
 *
 * The page is sized in CSS pixels, which map 1:1 to PostScript points at the 72 PPI
 * that expo-print renders at, so 595 x 842 is exactly A4. All margins are applied as
 * padding inside `.page` rather than through `@page`, because `@page { margin }` is
 * honoured on Android but ignored on iOS. Doing the spacing ourselves keeps both
 * platforms byte-identical.
 */

/**
 * Font stacks that can render Tamil as well as Latin.
 *
 * Item names on these bills are often written in Tamil. Rather than inlining a ~1 MB
 * webfont as base64 into every PDF, we name the Tamil faces both platforms already
 * ship -- Noto Sans Tamil on Android, Tamil Sangam MN on iOS -- ahead of the Latin
 * face. A run of Tamil text falls through to whichever is present; Latin text is
 * unaffected because the Tamil faces carry no Latin glyphs to match first.
 */
export const SERIF_STACK =
  "'Noto Serif Tamil', 'Noto Sans Tamil', 'Tamil Sangam MN', 'Times New Roman', Georgia, serif";
export const SANS_STACK =
  "'Noto Sans Tamil', 'Tamil Sangam MN', 'Helvetica Neue', Helvetica, Arial, sans-serif";

export const A4_WIDTH_PT = 595;
export const A4_HEIGHT_PT = 842;

export interface PageStyleOptions {
  /** Horizontal and vertical padding inside the page edge. */
  paddingX: number;
  paddingY: number;
  /** Base font size for body text. */
  fontSize: number;
  fontFamily: string;
}

export function baseCss(options: PageStyleOptions): string {
  return `
  @page { size: ${A4_WIDTH_PT}px ${A4_HEIGHT_PT}px; margin: 0; }

  * { box-sizing: border-box; }

  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    color: #111111;
    font-family: ${options.fontFamily};
    font-size: ${options.fontSize}px;
    line-height: 1.35;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .page {
    position: relative;
    width: ${A4_WIDTH_PT}px;
    height: ${A4_HEIGHT_PT}px;
    padding: ${options.paddingY}px ${options.paddingX}px ${options.paddingY + 18}px;
    page-break-after: always;
    break-after: page;
  }
  /* The final page must not emit a trailing blank sheet. */
  .page:last-child { page-break-after: auto; break-after: auto; }

  .page-footer {
    position: absolute;
    left: ${options.paddingX}px;
    right: ${options.paddingX}px;
    bottom: ${Math.max(10, options.paddingY - 12)}px;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    font-size: ${options.fontSize - 1}px;
    color: #555555;
  }

  table { border-collapse: collapse; width: 100%; }

  /* Repeat the column headings on every page the table spans. */
  thead { display: table-header-group; }
  tfoot { display: table-footer-group; }
  tr { page-break-inside: avoid; break-inside: avoid; }

  .items th, .items td {
    padding: 4px 5px;
    vertical-align: top;
    /* Long item names wrap instead of pushing the amount column off the page. */
    word-wrap: break-word;
    overflow-wrap: anywhere;
  }

  .num { text-align: right; font-variant-numeric: tabular-nums; }
  .center { text-align: center; }
  .bold { font-weight: 700; }
  .muted { color: #555555; }
  .uppercase { text-transform: uppercase; }
  .nowrap { white-space: nowrap; }

  .totals-block { page-break-inside: avoid; break-inside: avoid; }
  `;
}

/** Fixed column widths, in points, summing to the printable width. */
export interface ColumnWidths {
  sl: number;
  particulars: number;
  from: number;
  to: number;
  qty: number;
  rate: number;
  days: number;
  amount: number;
  remarks: number;
}

export function colgroupHtml(widths: ColumnWidths, showRemarks: boolean): string {
  const cols = [
    widths.sl,
    widths.particulars + (showRemarks ? 0 : widths.remarks),
    widths.from,
    widths.to,
    widths.qty,
    widths.rate,
    widths.days,
    widths.amount,
  ];
  const remarks = showRemarks ? `<col style="width:${widths.remarks}px"/>` : '';
  return `<colgroup>${cols
    .map((width) => `<col style="width:${width}px"/>`)
    .join('')}${remarks}</colgroup>`;
}
