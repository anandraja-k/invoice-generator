import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { AppHeader } from '@/components/common/AppHeader';
import { SearchBar } from '@/components/common/SearchBar';
import { CustomerCard } from '@/components/customer/CustomerCard';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Screen } from '@/components/common/Layout';
import { useTheme } from '@/theme/ThemeProvider';
import { useCustomerStore } from '@/store/customerStore';
import { useInvoiceStore } from '@/store/invoiceStore';
import { useToast } from '@/components/common/Toast';
import { searchCustomers } from '@/services/customerService';
import type { Customer } from '@/types/models';
import type { TabScreenProps } from '@/types/navigation';

export function CustomerListScreen({ navigation }: TabScreenProps<'Customers'>) {
  const { spacing } = useTheme();
  const toast = useToast();

  const customers = useCustomerStore((state) => state.customers);
  const removeCustomer = useCustomerStore((state) => state.removeCustomer);
  const invoices = useInvoiceStore((state) => state.invoices);

  const [query, setQuery] = useState('');
  const [pendingDelete, setPendingDelete] = useState<Customer | null>(null);

  const filtered = useMemo(() => searchCustomers(customers, query), [customers, query]);

  const invoiceCountFor = useCallback(
    (customerId: string) => invoices.filter((invoice) => invoice.customerId === customerId).length,
    [invoices],
  );

  const confirmDelete = useCallback(async () => {
    if (!pendingDelete) return;
    await removeCustomer(pendingDelete.id);
    toast.show(`${pendingDelete.name} deleted`, 'success');
    setPendingDelete(null);
  }, [pendingDelete, removeCustomer, toast]);

  const deleteMessage = pendingDelete
    ? (() => {
        const count = invoiceCountFor(pendingDelete.id);
        return count > 0
          ? `${pendingDelete.name} has ${count} invoice${count === 1 ? '' : 's'}. Those invoices keep their own copy of the customer details, so they will not change.`
          : `Delete ${pendingDelete.name}? This cannot be undone.`;
      })()
    : '';

  return (
    <Screen>
      <AppHeader
        title="Customers"
        variant="large"
        subtitle={`${customers.length} saved`}
        actions={[
          {
            icon: 'plus',
            label: 'Add customer',
            onPress: () => navigation.navigate('CustomerForm'),
          },
        ]}
      />

      <View style={{ padding: spacing.lg, paddingBottom: spacing.sm }}>
        <SearchBar value={query} onChangeText={setQuery} placeholder="Search name, phone or GSTIN" />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingBottom: spacing.xxxl,
          flexGrow: 1,
        }}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <CustomerCard
            customer={item}
            onPress={() => navigation.navigate('CustomerForm', { customerId: item.id })}
            onEdit={() => navigation.navigate('CustomerForm', { customerId: item.id })}
            onDelete={() => setPendingDelete(item)}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="account-group-outline"
            title={query ? 'No matching customers' : 'No customers yet'}
            message={
              query
                ? 'Try a different name, phone number or GSTIN.'
                : 'Add the businesses you hire material to, so you can bill them in one tap.'
            }
            actionLabel={query ? undefined : 'Add Customer'}
            onAction={query ? undefined : () => navigation.navigate('CustomerForm')}
          />
        }
      />

      <ConfirmDialog
        visible={pendingDelete !== null}
        title="Delete customer"
        message={deleteMessage}
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDelete}
        onDismiss={() => setPendingDelete(null)}
      />
    </Screen>
  );
}
