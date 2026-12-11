import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Card } from '@/components/common/Card';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useTheme } from '@/theme/ThemeProvider';
import { formatCurrency } from '@/utils/money';
import { formatDisplayDate } from '@/utils/date';
import type { Invoice } from '@/types/models';

interface InvoiceListCardProps {
  invoice: Invoice;
  onPress: () => void;
  onLongPress?: () => void;
}

export function InvoiceListCard({ invoice, onPress, onLongPress }: InvoiceListCardProps) {
  const { colors, spacing, typography } = useTheme();

  return (
    <Card
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityLabel={`Invoice ${invoice.invoiceNumber} for ${invoice.customerSnapshot.name}, ${formatCurrency(
        invoice.grandTotal,
      )}, ${invoice.status.toLowerCase()}`}
      style={{ marginBottom: spacing.md }}
    >
      <View style={styles.topRow}>
        <View style={{ flex: 1 }}>
          <Text style={[typography.label, { color: colors.primary }]}>{invoice.invoiceNumber}</Text>
          <Text numberOfLines={1} style={[typography.subheading, { color: colors.text, marginTop: 2 }]}>
            {invoice.customerSnapshot.name}
          </Text>
        </View>
        <StatusBadge status={invoice.status} small />
      </View>

      <View style={[styles.bottomRow, { marginTop: spacing.md }]}>
        <View style={styles.meta}>
          <MaterialCommunityIcons name="calendar-blank-outline" size={13} color={colors.textSubtle} />
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {formatDisplayDate(invoice.invoiceDate)}
          </Text>
          {invoice.items.length > 0 ? (
            <Text style={[typography.caption, { color: colors.textSubtle }]}>
              · {invoice.items.length} item{invoice.items.length === 1 ? '' : 's'}
            </Text>
          ) : null}
          {invoice.pdfUri ? (
            <MaterialCommunityIcons name="file-pdf-box" size={14} color={colors.danger} />
          ) : null}
        </View>

        <Text style={[typography.subheading, { color: colors.text }]}>
          {formatCurrency(invoice.grandTotal)}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  bottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 },
});
