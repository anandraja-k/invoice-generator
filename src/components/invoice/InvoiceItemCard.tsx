import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Card } from '@/components/common/Card';
import { IconButton } from '@/components/common/Buttons';
import { useTheme } from '@/theme/ThemeProvider';
import { formatCurrency, formatIndianNumber } from '@/utils/money';
import { formatDisplayDate } from '@/utils/date';
import type { InvoiceItem } from '@/types/models';

interface InvoiceItemCardProps {
  item: InvoiceItem;
  index: number;
  onEdit?: () => void;
  onDelete?: () => void;
}

/** One hire line, showing exactly how its amount was arrived at. */
export function InvoiceItemCard({ item, index, onEdit, onDelete }: InvoiceItemCardProps) {
  const { colors, spacing, typography } = useTheme();

  const quantityLabel = `${formatIndianNumber(item.quantity, item.quantity % 1 === 0 ? 0 : 2)}${
    item.unit ? ` ${item.unit}` : ''
  }`;

  // Spell out the arithmetic so the user can check the line at a glance.
  const formula =
    item.calculationType === 'daily'
      ? `${quantityLabel} × ${formatIndianNumber(item.rate)} × ${item.days ?? 0} days`
      : item.calculationType === 'quantity'
        ? `${quantityLabel} × ${formatIndianNumber(item.rate)}`
        : 'Manual amount';

  return (
    <Card style={{ marginBottom: spacing.md }}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[typography.caption, { color: colors.textSubtle }]}>Item {index + 1}</Text>
          <Text numberOfLines={2} style={[typography.subheading, { color: colors.text, marginTop: 1 }]}>
            {item.name || 'Untitled item'}
          </Text>
          {item.description ? (
            <Text numberOfLines={2} style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]}>
              {item.description}
            </Text>
          ) : null}
        </View>

        <View style={[styles.actions, { gap: spacing.xs }]}>
          {onEdit ? <IconButton icon="pencil-outline" label={`Edit ${item.name}`} onPress={onEdit} /> : null}
          {onDelete ? (
            <IconButton icon="trash-can-outline" label={`Remove ${item.name}`} tone="danger" onPress={onDelete} />
          ) : null}
        </View>
      </View>

      {item.calculationType === 'daily' && item.fromDate && item.toDate ? (
        <View style={[styles.dateRow, { marginTop: spacing.sm, gap: spacing.xs }]}>
          <MaterialCommunityIcons name="calendar-range" size={14} color={colors.textSubtle} />
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {formatDisplayDate(item.fromDate)} → {formatDisplayDate(item.toDate)}
          </Text>
        </View>
      ) : null}

      <View
        style={[
          styles.footerRow,
          {
            marginTop: spacing.md,
            paddingTop: spacing.md,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: colors.border,
          },
        ]}
      >
        <View style={{ flex: 1 }}>
          <Text style={[typography.caption, { color: colors.textSubtle }]}>{formula}</Text>
          {item.discount ? (
            <Text style={[typography.caption, { color: colors.warning, marginTop: 1 }]}>
              Less discount {formatCurrency(item.discount)}
            </Text>
          ) : null}
        </View>

        <Text style={[typography.heading, { color: colors.primary }]}>
          {formatCurrency(item.amount)}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'flex-start' },
  actions: { flexDirection: 'row', alignItems: 'center' },
  dateRow: { flexDirection: 'row', alignItems: 'center' },
  footerRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
});
