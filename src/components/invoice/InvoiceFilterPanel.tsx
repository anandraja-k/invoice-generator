import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/common/Card';
import { SelectInput } from '@/components/common/SelectInput';
import { DateInput } from '@/components/common/DateInput';
import { CurrencyInput } from '@/components/common/CurrencyInput';
import { TextButton } from '@/components/common/Buttons';
import { useTheme } from '@/theme/ThemeProvider';
import { useCustomerStore } from '@/store/customerStore';
import { INVOICE_STATUS_LABELS } from '@/constants/defaults';
import type { InvoiceStatus } from '@/types/models';

export interface InvoiceFilterValues {
  statuses: InvoiceStatus[];
  customerId?: string;
  fromDate?: string;
  toDate?: string;
  minAmount: string;
  maxAmount: string;
}

export const EMPTY_FILTERS: InvoiceFilterValues = {
  statuses: [],
  customerId: undefined,
  fromDate: undefined,
  toDate: undefined,
  minAmount: '',
  maxAmount: '',
};

/** True when at least one filter would actually narrow the list. */
export function hasActiveFilters(filters: InvoiceFilterValues): boolean {
  return (
    filters.statuses.length > 0 ||
    Boolean(filters.customerId) ||
    Boolean(filters.fromDate) ||
    Boolean(filters.toDate) ||
    filters.minAmount.trim() !== '' ||
    filters.maxAmount.trim() !== ''
  );
}

const STATUSES = Object.keys(INVOICE_STATUS_LABELS) as InvoiceStatus[];

interface InvoiceFilterPanelProps {
  value: InvoiceFilterValues;
  onChange: (value: InvoiceFilterValues) => void;
}

/** Status, customer, date range and amount range filters for the invoice list. */
export function InvoiceFilterPanel({ value, onChange }: InvoiceFilterPanelProps) {
  const { colors, spacing, typography, radius } = useTheme();
  const customers = useCustomerStore((state) => state.customers);

  const customerOptions = useMemo(
    () => [
      { value: '', label: 'All customers' },
      ...customers.map((customer) => ({ value: customer.id, label: customer.name })),
    ],
    [customers],
  );

  const patch = (next: Partial<InvoiceFilterValues>) => onChange({ ...value, ...next });

  const toggleStatus = (status: InvoiceStatus) =>
    patch({
      statuses: value.statuses.includes(status)
        ? value.statuses.filter((existing) => existing !== status)
        : [...value.statuses, status],
    });

  return (
    <Card style={{ marginTop: spacing.md }}>
      <View style={styles.headerRow}>
        <Text style={[typography.micro, { color: colors.textMuted, textTransform: 'uppercase' }]}>
          Filters
        </Text>
        {hasActiveFilters(value) ? (
          <TextButton label="Clear all" tone="danger" onPress={() => onChange(EMPTY_FILTERS)} />
        ) : null}
      </View>

      <Text style={[typography.label, { color: colors.textMuted, marginBottom: spacing.xs }]}>
        Status
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.md }}
      >
        {STATUSES.map((status) => {
          const active = value.statuses.includes(status);
          return (
            <Pressable
              key={status}
              onPress={() => toggleStatus(status)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`Filter by ${INVOICE_STATUS_LABELS[status]}`}
              style={({ pressed }) => [
                styles.chip,
                {
                  backgroundColor: active ? colors.primary : colors.surfaceSunken,
                  borderColor: active ? colors.primary : colors.border,
                  borderRadius: radius.pill,
                  paddingHorizontal: spacing.md,
                },
                pressed && { opacity: 0.8 },
              ]}
            >
              <Text style={[typography.label, { color: active ? colors.onPrimary : colors.textMuted }]}>
                {INVOICE_STATUS_LABELS[status]}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <SelectInput
        label="Customer"
        value={value.customerId ?? ''}
        options={customerOptions}
        onChange={(next) => patch({ customerId: next === '' ? undefined : next })}
      />

      <View style={[styles.row, { gap: spacing.md }]}>
        <View style={{ flex: 1 }}>
          <DateInput
            label="From"
            value={value.fromDate}
            onChange={(next) => patch({ fromDate: next })}
            placeholder="Any"
          />
        </View>
        <View style={{ flex: 1 }}>
          <DateInput
            label="To"
            value={value.toDate}
            onChange={(next) => patch({ toDate: next })}
            placeholder="Any"
          />
        </View>
      </View>

      <View style={[styles.row, { gap: spacing.md }]}>
        <View style={{ flex: 1 }}>
          <CurrencyInput
            label="Min amount"
            value={value.minAmount}
            onChangeValue={(next) => patch({ minAmount: next })}
            placeholder="Any"
          />
        </View>
        <View style={{ flex: 1 }}>
          <CurrencyInput
            label="Max amount"
            value={value.maxAmount}
            onChangeValue={(next) => patch({ maxAmount: next })}
            placeholder="Any"
          />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  row: { flexDirection: 'row' },
  chip: { height: 32, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
});
