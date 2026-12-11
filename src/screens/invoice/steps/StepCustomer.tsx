import React, { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SearchBar } from '@/components/common/SearchBar';
import { CustomerCard } from '@/components/customer/CustomerCard';
import { EmptyState } from '@/components/common/EmptyState';
import { SecondaryButton } from '@/components/common/Buttons';
import { useTheme } from '@/theme/ThemeProvider';
import { useCustomerStore } from '@/store/customerStore';
import { searchCustomers } from '@/services/customerService';
import type { Customer } from '@/types/models';

interface StepCustomerProps {
  selectedId?: string;
  onSelect: (customer: Customer) => void;
  onCreateNew: () => void;
}

/** Step 1: pick who the invoice is for, or go and add them. */
export function StepCustomer({ selectedId, onSelect, onCreateNew }: StepCustomerProps) {
  const { colors, spacing, typography } = useTheme();
  const customers = useCustomerStore((state) => state.customers);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => searchCustomers(customers, query), [customers, query]);

  return (
    <ScrollView
      contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl, flexGrow: 1 }}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[typography.heading, { color: colors.text }]}>Who is this invoice for?</Text>
      <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2, marginBottom: spacing.lg }]}>
        The customer&apos;s details are copied onto the invoice, so later edits to the customer
        will not change invoices you have already raised.
      </Text>

      {customers.length > 0 ? (
        <View style={{ marginBottom: spacing.md }}>
          <SearchBar value={query} onChangeText={setQuery} placeholder="Search customers" />
        </View>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          icon="account-plus-outline"
          title={query ? 'No matching customers' : 'No customers yet'}
          message={
            query
              ? 'Try a different name, phone number or GSTIN.'
              : 'Add the business you are billing, then come back to finish this invoice.'
          }
          actionLabel="Add Customer"
          onAction={onCreateNew}
        />
      ) : (
        <>
          {filtered.map((customer) => (
            <CustomerCard
              key={customer.id}
              customer={customer}
              selected={customer.id === selectedId}
              onPress={() => onSelect(customer)}
            />
          ))}

          <SecondaryButton
            label="Add New Customer"
            icon="plus"
            onPress={onCreateNew}
            fullWidth
            style={{ marginTop: spacing.sm }}
          />
        </>
      )}
    </ScrollView>
  );
}
