import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { AppHeader } from '@/components/common/AppHeader';
import { SearchBar } from '@/components/common/SearchBar';
import { ProductCard } from '@/components/product/ProductCard';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Screen } from '@/components/common/Layout';
import { useTheme } from '@/theme/ThemeProvider';
import { useProductStore } from '@/store/productStore';
import { useToast } from '@/components/common/Toast';
import { searchProducts } from '@/services/productService';
import type { Product } from '@/types/models';
import type { TabScreenProps } from '@/types/navigation';

export function ProductListScreen({ navigation }: TabScreenProps<'Products'>) {
  const { spacing } = useTheme();
  const toast = useToast();

  const products = useProductStore((state) => state.products);
  const removeProduct = useProductStore((state) => state.removeProduct);

  const [query, setQuery] = useState('');
  const [pendingDelete, setPendingDelete] = useState<Product | null>(null);

  const filtered = useMemo(() => searchProducts(products, query), [products, query]);

  const confirmDelete = useCallback(async () => {
    if (!pendingDelete) return;
    await removeProduct(pendingDelete.id);
    toast.show(`${pendingDelete.name} deleted`, 'success');
    setPendingDelete(null);
  }, [pendingDelete, removeProduct, toast]);

  return (
    <Screen>
      <AppHeader
        title="Products"
        variant="large"
        subtitle={`${products.length} hire items`}
        actions={[{ icon: 'plus', label: 'Add product', onPress: () => navigation.navigate('ProductForm') }]}
      />

      <View style={{ padding: spacing.lg, paddingBottom: spacing.sm }}>
        <SearchBar value={query} onChangeText={setQuery} placeholder="Search items" />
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
          <ProductCard
            product={item}
            onPress={() => navigation.navigate('ProductForm', { productId: item.id })}
            onEdit={() => navigation.navigate('ProductForm', { productId: item.id })}
            onDelete={() => setPendingDelete(item)}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="package-variant-closed"
            title={query ? 'No matching items' : 'No items yet'}
            message={
              query
                ? 'Try a different name or HSN code.'
                : 'Save the material you hire out with its usual rate, and adding it to an invoice becomes one tap.'
            }
            actionLabel={query ? undefined : 'Add Item'}
            onAction={query ? undefined : () => navigation.navigate('ProductForm')}
          />
        }
      />

      <ConfirmDialog
        visible={pendingDelete !== null}
        title="Delete item"
        message={
          pendingDelete
            ? `Delete ${pendingDelete.name}? Invoices that already use it keep their own copy and will not change.`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDelete}
        onDismiss={() => setPendingDelete(null)}
      />
    </Screen>
  );
}
