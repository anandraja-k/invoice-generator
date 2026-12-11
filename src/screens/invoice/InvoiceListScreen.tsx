import React, { useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { AppHeader } from '@/components/common/AppHeader';
import { SearchBar } from '@/components/common/SearchBar';
import { InvoiceListCard } from '@/components/invoice/InvoiceListCard';
import {
  EMPTY_FILTERS,
  hasActiveFilters,
  InvoiceFilterPanel,
  type InvoiceFilterValues,
} from '@/components/invoice/InvoiceFilterPanel';
import { EmptyState } from '@/components/common/EmptyState';
import { Screen } from '@/components/common/Layout';
import { useTheme } from '@/theme/ThemeProvider';
import { useInvoiceStore } from '@/store/invoiceStore';
import { filterInvoices } from '@/services/invoiceQueryService';
import { parseNumericInput } from '@/models/schemas';
import { formatCurrency } from '@/utils/money';
import type { TabScreenProps } from '@/types/navigation';

export function InvoiceListScreen({ navigation }: TabScreenProps<'Invoices'>) {
  const { spacing } = useTheme();

  const invoices = useInvoiceStore((state) => state.invoices);

  const [query, setQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<InvoiceFilterValues>(EMPTY_FILTERS);

  const filtered = useMemo(
    () =>
      filterInvoices(invoices, {
        query,
        statuses: filters.statuses.length ? filters.statuses : undefined,
        customerId: filters.customerId,
        fromDate: filters.fromDate,
        toDate: filters.toDate,
        // Blank means "no bound", which is different from a bound of zero.
        minAmount: filters.minAmount.trim() ? parseNumericInput(filters.minAmount) : undefined,
        maxAmount: filters.maxAmount.trim() ? parseNumericInput(filters.maxAmount) : undefined,
      }),
    [invoices, query, filters],
  );

  // Drafts and cancellations are documents, not sales, so they stay out of the total.
  const total = useMemo(
    () =>
      filtered
        .filter((invoice) => invoice.status !== 'CANCELLED' && invoice.status !== 'DRAFT')
        .reduce((sum, invoice) => sum + invoice.grandTotal, 0),
    [filtered],
  );

  const filterActive = hasActiveFilters(filters);

  return (
    <Screen>
      <AppHeader
        title="Invoices"
        variant="large"
        subtitle={`${filtered.length} of ${invoices.length} · ${formatCurrency(total)}`}
        actions={[
          { icon: 'plus', label: 'Create invoice', onPress: () => navigation.navigate('CreateInvoice') },
        ]}
      />

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingBottom: spacing.xxxl,
          flexGrow: 1,
        }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ paddingTop: spacing.lg, paddingBottom: spacing.md }}>
            <SearchBar
              value={query}
              onChangeText={setQuery}
              placeholder="Search number, customer, phone or GSTIN"
              onFilterPress={() => setShowFilters((open) => !open)}
              filterActive={filterActive}
            />
            {showFilters ? <InvoiceFilterPanel value={filters} onChange={setFilters} /> : null}
          </View>
        }
        renderItem={({ item }) => (
          <InvoiceListCard
            invoice={item}
            onPress={() => navigation.navigate('InvoiceDetail', { invoiceId: item.id })}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="file-document-outline"
            title={query || filterActive ? 'No matching invoices' : 'No invoices yet'}
            message={
              query || filterActive
                ? 'Try a different search, or clear the filters.'
                : 'Raise your first invoice and it will appear here.'
            }
            actionLabel={query || filterActive ? undefined : 'Create Invoice'}
            onAction={query || filterActive ? undefined : () => navigation.navigate('CreateInvoice')}
          />
        }
      />
    </Screen>
  );
}
