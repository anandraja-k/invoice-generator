import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Card } from '@/components/common/Card';
import { IconButton } from '@/components/common/Buttons';
import { useTheme } from '@/theme/ThemeProvider';
import { formatCustomerSubtitle } from '@/services/customerService';
import type { Customer } from '@/types/models';

interface CustomerCardProps {
  customer: Customer;
  onPress?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  selected?: boolean;
}

export function CustomerCard({ customer, onPress, onEdit, onDelete, selected }: CustomerCardProps) {
  const { colors, spacing, typography, radius } = useTheme();
  const subtitle = formatCustomerSubtitle(customer);
  const initials = customer.name.trim().slice(0, 2).toUpperCase();

  return (
    <Card
      onPress={onPress}
      accessibilityLabel={`${customer.name}${subtitle ? `, ${subtitle}` : ''}`}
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
            backgroundColor: colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={[typography.label, { color: colors.primary }]}>{initials}</Text>
        </View>

        <View style={{ flex: 1, marginLeft: spacing.md }}>
          <Text numberOfLines={1} style={[typography.subheading, { color: colors.text }]}>
            {customer.name}
          </Text>
          {subtitle ? (
            <Text numberOfLines={1} style={[typography.caption, { color: colors.textMuted, marginTop: 1 }]}>
              {subtitle}
            </Text>
          ) : null}

          <View style={[styles.metaRow, { marginTop: spacing.xs, gap: spacing.md }]}>
            {customer.gstin ? (
              <View style={styles.meta}>
                <MaterialCommunityIcons name="file-certificate-outline" size={12} color={colors.textSubtle} />
                <Text style={[typography.caption, { color: colors.textSubtle }]}>{customer.gstin}</Text>
              </View>
            ) : null}
            {customer.phone ? (
              <View style={styles.meta}>
                <MaterialCommunityIcons name="phone-outline" size={12} color={colors.textSubtle} />
                <Text style={[typography.caption, { color: colors.textSubtle }]}>{customer.phone}</Text>
              </View>
            ) : null}
          </View>
        </View>

        {selected ? (
          <MaterialCommunityIcons name="check-circle" size={22} color={colors.primary} />
        ) : (
          <View style={[styles.actions, { gap: spacing.xs }]}>
            {onEdit ? <IconButton icon="pencil-outline" label={`Edit ${customer.name}`} onPress={onEdit} /> : null}
            {onDelete ? (
              <IconButton
                icon="trash-can-outline"
                label={`Delete ${customer.name}`}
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
  meta: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  actions: { flexDirection: 'row', alignItems: 'center' },
});
