import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { InvoiceItemCard } from '@/components/invoice/InvoiceItemCard';
import { PrimaryButton } from '@/components/common/Buttons';
import { EmptyState } from '@/components/common/EmptyState';
import { useTheme } from '@/theme/ThemeProvider';
import { formatCurrency } from '@/utils/money';
import type { Invoice, InvoiceTotals } from '@/types/models';

interface StepItemsProps {
  draft: Invoice;
  totals: InvoiceTotals;
  onAddItem: () => void;
  onEditItem: (itemId: string) => void;
  onDeleteItem: (itemId: string) => void;
}

/** Step 3: the hire lines. Amounts update as soon as a line changes. */
export function StepItems({ draft, totals, onAddItem, onEditItem, onDeleteItem }: StepItemsProps) {
  const { colors, spacing, typography, radius } = useTheme();

  return (
    <ScrollView
      contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl, flexGrow: 1 }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[typography.heading, { color: colors.text }]}>Items</Text>
          <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]}>
            {draft.items.length === 0
              ? 'Add the material hired and the period it was on hire.'
              : `${draft.items.length} item${draft.items.length === 1 ? '' : 's'} on this invoice`}
          </Text>
        </View>
      </View>

      {draft.items.length === 0 ? (
        <EmptyState
          icon="playlist-plus"
          title="No items yet"
          message="Each line can be billed per day, per quantity, or as a fixed amount."
          actionLabel="Add Item"
          onAction={onAddItem}
        />
      ) : (
        <View style={{ marginTop: spacing.lg }}>
          {draft.items.map((item, index) => (
            <InvoiceItemCard
              key={item.id}
              item={item}
              index={index}
              onEdit={() => onEditItem(item.id)}
              onDelete={() => onDeleteItem(item.id)}
            />
          ))}

          <PrimaryButton label="Add Item" icon="plus" onPress={onAddItem} fullWidth />

          <View
            style={[
              styles.subtotalRow,
              {
                backgroundColor: colors.primarySoft,
                borderRadius: radius.md,
                padding: spacing.md,
                marginTop: spacing.lg,
              },
            ]}
          >
            <Text style={[typography.subheading, { color: colors.primary }]}>Subtotal</Text>
            <Text style={[typography.subheading, { color: colors.primary }]}>
              {formatCurrency(totals.subtotal)}
            </Text>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center' },
  subtotalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
