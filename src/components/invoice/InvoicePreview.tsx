import React, { useMemo } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { formatCurrency, formatIndianNumber } from '@/utils/money';
import { formatShortDate } from '@/utils/date';
import { numberToWords } from '@/utils/numberToWords';
import {
  formatBusinessAddressLines,
  formatPhoneLine,
  hasPrintableBankDetails,
} from '@/services/businessService';
import { formatCustomerAddressLines } from '@/services/customerService';
import type { BusinessProfile, Invoice, InvoiceSettings } from '@/types/models';

interface InvoicePreviewProps {
  invoice: Invoice;
  business: BusinessProfile;
  settings: InvoiceSettings;
}

/**
 * An on-screen rendering of the printed document.
 *
 * Deliberately a separate implementation from the PDF templates: this one has to be
 * scrollable and legible on a phone, while the PDF has to paginate onto fixed A4
 * sheets. Both read the same already-computed invoice, so the figures always agree.
 */
export function InvoicePreview({ invoice, business, settings }: InvoicePreviewProps) {
  const { colors, spacing, radius } = useTheme();

  const addressLines = useMemo(() => formatBusinessAddressLines(business), [business]);
  const customerLines = useMemo(
    () => formatCustomerAddressLines(invoice.customerSnapshot),
    [invoice.customerSnapshot],
  );
  const phones = useMemo(() => formatPhoneLine(business), [business]);

  const ink = '#111111';
  const rule = '#444444';
  const faintRule = '#cccccc';

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.surfaceSunken }}
      contentContainerStyle={{ padding: spacing.lg }}
    >
      {/* The sheet keeps a paper-white background in both themes: this is a preview
          of a printed page, not a themed screen. */}
      <View style={[styles.sheet, { borderRadius: radius.sm }]}>
        <View style={[styles.head, { borderBottomColor: rule }]}>
          {settings.showLogo && business.logoUri ? (
            <Image source={{ uri: business.logoUri }} style={styles.logo} resizeMode="contain" />
          ) : null}
          <Text style={styles.bizName}>{business.businessName}</Text>
          {business.subtitle ? <Text style={styles.bizSub}>({business.subtitle})</Text> : null}
          {addressLines.map((line) => (
            <Text key={line} style={styles.bizLine}>
              {line}
            </Text>
          ))}
          {phones ? <Text style={styles.bizLine}>CELL: {phones}</Text> : null}
          {business.gstin ? <Text style={styles.bizGst}>GST No: {business.gstin}</Text> : null}
        </View>

        <View style={[styles.title, { borderBottomColor: rule }]}>
          <Text style={styles.titleText}>INVOICE</Text>
        </View>

        <View style={[styles.parties, { borderBottomColor: rule }]}>
          <View style={[styles.partyLeft, { borderRightColor: rule }]}>
            <Text style={styles.partyLabel}>TO</Text>
            <Text style={styles.partyName}>{invoice.customerSnapshot.name}</Text>
            {customerLines.map((line) => (
              <Text key={line} style={styles.partyLine}>
                {line}
              </Text>
            ))}
            {invoice.customerSnapshot.gstin ? (
              <Text style={styles.partyLine}>GSTIN: {invoice.customerSnapshot.gstin}</Text>
            ) : null}
          </View>
          <View style={styles.partyRight}>
            {invoice.placeOfSupply ? <MetaRow label="Place of Supply" value={invoice.placeOfSupply} /> : null}
            <MetaRow label="Bill No" value={invoice.invoiceNumber} />
            <MetaRow label="Invoice Date" value={formatShortDate(invoice.invoiceDate)} />
            {invoice.dueDate ? <MetaRow label="Due Date" value={formatShortDate(invoice.dueDate)} /> : null}
          </View>
        </View>

        <View style={[styles.tableHead, { borderBottomColor: rule }]}>
          <Text style={[styles.th, styles.colSl]}>SL</Text>
          <Text style={[styles.th, styles.colName]}>PARTICULARS</Text>
          <Text style={[styles.th, styles.colQty]}>QTY</Text>
          <Text style={[styles.th, styles.colRate]}>RATE</Text>
          <Text style={[styles.th, styles.colDays]}>DAYS</Text>
          <Text style={[styles.th, styles.colAmount]}>AMOUNT</Text>
        </View>

        {invoice.items.length === 0 ? (
          <Text style={styles.noItems}>No items added yet</Text>
        ) : (
          invoice.items.map((item, index) => (
            <View key={item.id} style={[styles.tr, { borderBottomColor: faintRule }]}>
              <Text style={[styles.td, styles.colSl]}>{index + 1}</Text>
              <View style={styles.colName}>
                <Text style={styles.tdName}>{item.name}</Text>
                {item.calculationType === 'daily' && item.fromDate && item.toDate ? (
                  <Text style={styles.tdMeta}>
                    {formatShortDate(item.fromDate)} – {formatShortDate(item.toDate)}
                  </Text>
                ) : null}
              </View>
              <Text style={[styles.td, styles.colQty, styles.num]}>
                {formatIndianNumber(item.quantity, item.quantity % 1 === 0 ? 0 : 2)}
              </Text>
              <Text style={[styles.td, styles.colRate, styles.num]}>{formatIndianNumber(item.rate)}</Text>
              <Text style={[styles.td, styles.colDays, styles.num]}>
                {item.calculationType === 'daily' ? (item.days ?? '') : ''}
              </Text>
              <Text style={[styles.td, styles.colAmount, styles.num]}>
                {formatIndianNumber(item.amount)}
              </Text>
            </View>
          ))
        )}

        <View style={[styles.totals, { borderTopColor: rule }]}>
          <TotalRow label="Total Amount" value={formatIndianNumber(invoice.subtotal)} />
          {invoice.discount > 0 ? (
            <TotalRow label="Discount" value={`- ${formatIndianNumber(invoice.discount)}`} />
          ) : null}
          {invoice.discount > 0 ? (
            <TotalRow label="Taxable Amount" value={formatIndianNumber(invoice.taxableAmount)} />
          ) : null}
          {invoice.cgstAmount > 0 ? (
            <TotalRow label={`CGST ${invoice.cgstRate}%`} value={formatIndianNumber(invoice.cgstAmount)} />
          ) : null}
          {invoice.sgstAmount > 0 ? (
            <TotalRow label={`SGST ${invoice.sgstRate}%`} value={formatIndianNumber(invoice.sgstAmount)} />
          ) : null}
          {invoice.igstAmount > 0 ? (
            <TotalRow label={`IGST ${invoice.igstRate}%`} value={formatIndianNumber(invoice.igstAmount)} />
          ) : null}
          {invoice.roundOff !== 0 ? (
            <TotalRow label="Round Off" value={formatIndianNumber(invoice.roundOff)} />
          ) : null}

          <View style={[styles.grandRow, { borderTopColor: rule }]}>
            <Text style={styles.grandLabel}>Grand Total</Text>
            <Text style={styles.grandValue}>{formatCurrency(invoice.grandTotal)}</Text>
          </View>
        </View>

        {settings.showAmountInWords ? (
          <View style={styles.block}>
            <Text style={styles.blockLabel}>AMOUNT IN WORDS</Text>
            <Text style={styles.words}>{numberToWords(invoice.grandTotal)}</Text>
          </View>
        ) : null}

        {settings.showBankDetails && hasPrintableBankDetails(business) ? (
          <View style={styles.block}>
            <Text style={styles.blockLabel}>BANK DETAILS</Text>
            <Text style={styles.blockLine}>A/c Name: {business.bankDetails!.accountHolderName}</Text>
            <Text style={styles.blockLine}>{business.bankDetails!.bankName}</Text>
            <Text style={styles.blockLine}>A/c No: {business.bankDetails!.accountNumber}</Text>
            <Text style={styles.blockLine}>IFSC: {business.bankDetails!.ifsc}</Text>
          </View>
        ) : null}

        {invoice.notes ? (
          <View style={styles.block}>
            <Text style={styles.blockLabel}>NOTES</Text>
            <Text style={styles.blockLine}>{invoice.notes}</Text>
          </View>
        ) : null}

        {settings.showSignature ? (
          <View style={[styles.signArea, { borderTopColor: rule }]}>
            <Text style={styles.signFor}>For {business.businessName}</Text>
            {business.signatureUri ? (
              <Image source={{ uri: business.signatureUri }} style={styles.signImage} resizeMode="contain" />
            ) : (
              <View style={styles.signGap} />
            )}
            <Text style={[styles.signLabel, { borderTopColor: ink }]}>Authorised Signatory</Text>
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaRow}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue}>{value}</Text>
    </View>
  );
}

function TotalRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.totalRow}>
      <Text style={styles.totalLabel}>{label}</Text>
      <Text style={styles.totalValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    backgroundColor: '#ffffff',
    borderWidth: 1.2,
    borderColor: '#444444',
    overflow: 'hidden',
  },
  head: { alignItems: 'center', paddingVertical: 12, paddingHorizontal: 12, borderBottomWidth: 1.2 },
  logo: { width: 52, height: 52, marginBottom: 6 },
  bizName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111111',
    textAlign: 'center',
    letterSpacing: 0.4,
  },
  bizSub: { fontSize: 11, fontStyle: 'italic', color: '#222222', marginTop: 1 },
  bizLine: { fontSize: 11, color: '#222222', textAlign: 'center' },
  bizGst: { fontSize: 11, fontWeight: '700', color: '#111111', marginTop: 2 },

  title: { alignItems: 'center', paddingVertical: 4, backgroundColor: '#f0f0f0', borderBottomWidth: 1.2 },
  titleText: { fontSize: 13, fontWeight: '700', letterSpacing: 4, color: '#111111' },

  parties: { flexDirection: 'row', borderBottomWidth: 1.2 },
  partyLeft: { flex: 1.35, padding: 10, borderRightWidth: 1.2 },
  partyRight: { flex: 1, padding: 10 },
  partyLabel: { fontSize: 9, color: '#555555', letterSpacing: 0.6 },
  partyName: { fontSize: 13, fontWeight: '700', color: '#111111', marginTop: 1 },
  partyLine: { fontSize: 11, color: '#222222' },

  metaRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 6, paddingVertical: 1 },
  metaLabel: { fontSize: 10, color: '#555555' },
  metaValue: { fontSize: 10, fontWeight: '700', color: '#111111', flexShrink: 1, textAlign: 'right' },

  tableHead: {
    flexDirection: 'row',
    backgroundColor: '#ececec',
    paddingVertical: 5,
    paddingHorizontal: 6,
    borderBottomWidth: 1.2,
  },
  th: { fontSize: 9, fontWeight: '700', color: '#111111', letterSpacing: 0.3 },
  tr: { flexDirection: 'row', paddingVertical: 5, paddingHorizontal: 6, borderBottomWidth: 1 },
  td: { fontSize: 11, color: '#222222' },
  tdName: { fontSize: 11, fontWeight: '600', color: '#111111' },
  tdMeta: { fontSize: 9.5, color: '#666666' },
  num: { textAlign: 'right' },

  colSl: { width: 22 },
  colName: { flex: 1, paddingRight: 4 },
  colQty: { width: 48 },
  colRate: { width: 48 },
  colDays: { width: 36 },
  colAmount: { width: 74 },

  noItems: { fontSize: 11, color: '#777777', textAlign: 'center', paddingVertical: 18 },

  totals: { borderTopWidth: 1.2, paddingHorizontal: 10, paddingTop: 6 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  totalLabel: { fontSize: 11, color: '#333333' },
  totalValue: { fontSize: 11, color: '#111111', fontWeight: '600' },
  grandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1.2,
    marginTop: 5,
    paddingVertical: 7,
  },
  grandLabel: { fontSize: 13, fontWeight: '700', color: '#111111' },
  grandValue: { fontSize: 15, fontWeight: '700', color: '#111111' },

  block: { paddingHorizontal: 10, paddingTop: 8 },
  blockLabel: { fontSize: 9, color: '#555555', letterSpacing: 0.6 },
  blockLine: { fontSize: 11, color: '#222222' },
  words: { fontSize: 11, fontWeight: '700', fontStyle: 'italic', color: '#111111' },

  signArea: { borderTopWidth: 1.2, marginTop: 12, padding: 10, alignItems: 'flex-end' },
  signFor: { fontSize: 11, fontWeight: '700', color: '#111111' },
  signImage: { width: 120, height: 40, marginVertical: 2 },
  signGap: { height: 34 },
  signLabel: { fontSize: 10, color: '#111111', borderTopWidth: 1, paddingTop: 2, minWidth: 130, textAlign: 'center' },
});
