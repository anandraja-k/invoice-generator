import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/common/Card';
import { DetailRow, Divider } from '@/components/common/Layout';
import { useTheme } from '@/theme/ThemeProvider';
import { formatCurrency } from '@/utils/money';
import { numberToWords } from '@/utils/numberToWords';
import type { InvoiceTotals } from '@/types/models';

interface InvoiceSummaryProps {
  totals: InvoiceTotals;
  showWords?: boolean;
  title?: string;
}

/**
 * The money block, shown identically wherever totals appear.
 *
 * Every figure comes from the calculation engine; nothing is computed here.
 */
export function InvoiceSummary({ totals, showWords = true, title = 'Summary' }: InvoiceSummaryProps) {
  const { colors, spacing, typography, radius } = useTheme();

  return (
    <Card style={{ marginBottom: spacing.md }}>
      <Text style={[typography.micro, { color: colors.textMuted, textTransform: 'uppercase' }]}>
        {title}
      </Text>

      <View style={{ marginTop: spacing.sm }}>
        <DetailRow label="Subtotal" value={formatCurrency(totals.subtotal)} />
        {totals.discount > 0 ? (
          <DetailRow label="Discount" value={`- ${formatCurrency(totals.discount)}`} tone="danger" />
        ) : null}
        {totals.discount > 0 ? (
          <DetailRow label="Taxable amount" value={formatCurrency(totals.taxableAmount)} />
        ) : null}

        {totals.cgstAmount > 0 || totals.sgstAmount > 0 ? (
          <>
            <DetailRow label={`CGST ${totals.cgstRate}%`} value={formatCurrency(totals.cgstAmount)} />
            <DetailRow label={`SGST ${totals.sgstRate}%`} value={formatCurrency(totals.sgstAmount)} />
          </>
        ) : null}

        {totals.igstAmount > 0 ? (
          <DetailRow label={`IGST ${totals.igstRate}%`} value={formatCurrency(totals.igstAmount)} />
        ) : null}

        {totals.totalTax === 0 ? <DetailRow label="GST" value="Not applicable" tone="muted" /> : null}

        {totals.roundOff !== 0 ? (
          <DetailRow label="Round off" value={formatCurrency(totals.roundOff)} tone="muted" />
        ) : null}
      </View>

      <Divider spacingY={spacing.sm} />

      <View
        style={[
          styles.grandRow,
          {
            backgroundColor: colors.primarySoft,
            borderRadius: radius.md,
            padding: spacing.md,
          },
        ]}
      >
        <Text style={[typography.subheading, { color: colors.primary }]}>Grand Total</Text>
        <Text style={[typography.title, { color: colors.primary }]}>
          {formatCurrency(totals.grandTotal)}
        </Text>
      </View>

      {showWords ? (
        <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.sm, fontStyle: 'italic' }]}>
          {numberToWords(totals.grandTotal)}
        </Text>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  grandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
});
