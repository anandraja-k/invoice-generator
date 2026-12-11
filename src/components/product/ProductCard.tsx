import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Card } from '@/components/common/Card';
import { IconButton } from '@/components/common/Buttons';
import { useTheme } from '@/theme/ThemeProvider';
import { formatCurrency } from '@/utils/money';
import type { Product } from '@/types/models';

interface ProductCardProps {
  product: Product;
  onPress?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  selected?: boolean;
}

export function ProductCard({ product, onPress, onEdit, onDelete, selected }: ProductCardProps) {
  const { colors, spacing, typography, radius } = useTheme();

  return (
    <Card
      onPress={onPress}
      accessibilityLabel={`${product.name}, rate ${formatCurrency(product.defaultRate ?? 0)}`}
      style={[
        { marginBottom: spacing.md },
        selected && { borderWidth: 2, borderColor: colors.primary },
      ]}
    >
      <View style={styles.row}>
        <View
          style={{
            width: 42,
            height: 42,
            borderRadius: radius.md,
            backgroundColor: colors.accentSoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <MaterialCommunityIcons name="package-variant-closed" size={20} color={colors.accent} />
        </View>

        <View style={{ flex: 1, marginLeft: spacing.md }}>
          <Text numberOfLines={1} style={[typography.subheading, { color: colors.text }]}>
            {product.name}
          </Text>
          {product.description ? (
            <Text numberOfLines={1} style={[typography.caption, { color: colors.textMuted, marginTop: 1 }]}>
              {product.description}
            </Text>
          ) : null}

          <View style={[styles.metaRow, { marginTop: spacing.xs, gap: spacing.md }]}>
            <Text style={[typography.label, { color: colors.primary }]}>
              {formatCurrency(product.defaultRate ?? 0)}
              {product.unit ? (
                <Text style={[typography.caption, { color: colors.textSubtle }]}> / {product.unit}</Text>
              ) : null}
            </Text>
            {product.gstRate ? (
              <Text style={[typography.caption, { color: colors.textSubtle }]}>GST {product.gstRate}%</Text>
            ) : null}
            {product.hsnCode ? (
              <Text style={[typography.caption, { color: colors.textSubtle }]}>HSN {product.hsnCode}</Text>
            ) : null}
          </View>
        </View>

        {selected ? (
          <MaterialCommunityIcons name="check-circle" size={22} color={colors.primary} />
        ) : (
          <View style={[styles.actions, { gap: spacing.xs }]}>
            {onEdit ? <IconButton icon="pencil-outline" label={`Edit ${product.name}`} onPress={onEdit} /> : null}
            {onDelete ? (
              <IconButton
                icon="trash-can-outline"
                label={`Delete ${product.name}`}
                tone="danger"
                onPress={onDelete}
              />
            ) : null}
          </View>
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  actions: { flexDirection: 'row', alignItems: 'center' },
});
