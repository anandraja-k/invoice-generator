import React, { useCallback, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { StatTile } from '@/components/common/StatTile';
import { InvoiceListCard } from '@/components/invoice/InvoiceListCard';
import { EmptyState } from '@/components/common/EmptyState';
import { PrimaryButton } from '@/components/common/Buttons';
import { useInvoiceStore } from '@/store/invoiceStore';
import { useBusinessStore } from '@/store/businessStore';
import { useCustomerStore } from '@/store/customerStore';
import { calculateDashboardStats } from '@/services/invoiceQueryService';
import { formatCompactCurrency } from '@/utils/money';
import { isBusinessProfileComplete } from '@/services/businessService';
import type { TabScreenProps } from '@/types/navigation';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

export function DashboardScreen({ navigation }: TabScreenProps<'Home'>) {
  const { colors, spacing, typography, radius } = useTheme();
  const insets = useSafeAreaInsets();

  const invoices = useInvoiceStore((state) => state.invoices);
  const profile = useBusinessStore((state) => state.profile);
  const customerCount = useCustomerStore((state) => state.customers.length);

  const stats = useMemo(() => calculateDashboardStats(invoices), [invoices]);
  const recent = useMemo(() => invoices.slice(0, 5), [invoices]);

  const createInvoice = useCallback(() => {
    navigation.navigate('CreateInvoice');
  }, [navigation]);

  const quickActions: { label: string; icon: IconName; onPress: () => void }[] = [
    { label: 'Customers', icon: 'account-group-outline', onPress: () => navigation.navigate('Customers') },
    { label: 'Products', icon: 'package-variant-closed', onPress: () => navigation.navigate('Products') },
    { label: 'History', icon: 'history', onPress: () => navigation.navigate('Invoices') },
    { label: 'Business', icon: 'store-outline', onPress: () => navigation.navigate('BusinessProfile') },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingBottom: spacing.xxxl }}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={{
          backgroundColor: colors.primary,
          paddingTop: insets.top + spacing.lg,
          paddingBottom: spacing.xxl,
          paddingHorizontal: spacing.lg,
          borderBottomLeftRadius: radius.xl,
          borderBottomRightRadius: radius.xl,
        }}
      >
        <Text style={[typography.caption, { color: colors.onPrimary, opacity: 0.75 }]}>
          {profile?.subtitle ?? 'Invoice Generator'}
        </Text>
        <Text
          accessibilityRole="header"
          numberOfLines={2}
          style={[typography.title, { color: colors.onPrimary, marginTop: 2 }]}
        >
          {profile?.businessName ?? 'Set up your business'}
        </Text>

        <PrimaryButton
          label="Create Invoice"
          icon="plus"
          onPress={createInvoice}
          variant="inverse"
          style={{ marginTop: spacing.lg }}
          accessibilityHint="Starts a new invoice"
        />
      </View>

      {!isBusinessProfileComplete(profile) ? (
        <Pressable
          onPress={() => navigation.navigate('BusinessProfile')}
          accessibilityRole="button"
          accessibilityLabel="Complete your business profile"
          style={({ pressed }) => [
            styles.banner,
            {
              backgroundColor: colors.warningSoft,
              borderRadius: radius.md,
              margin: spacing.lg,
              marginBottom: 0,
              padding: spacing.md,
            },
            pressed && { opacity: 0.85 },
          ]}
        >
          <MaterialCommunityIcons name="alert-circle-outline" size={20} color={colors.warning} />
          <Text style={[typography.caption, { color: colors.warning, flex: 1 }]}>
            Add your business name, address and phone so they appear on every invoice.
          </Text>
          <MaterialCommunityIcons name="chevron-right" size={20} color={colors.warning} />
        </Pressable>
      ) : null}

      <View style={{ padding: spacing.lg, gap: spacing.md }}>
        <View style={[styles.statRow, { gap: spacing.md }]}>
          <StatTile
            label="Total Invoices"
            value={String(stats.totalInvoices)}
            icon="file-document-multiple-outline"
            onPress={() => navigation.navigate('Invoices')}
          />
          <StatTile
            label="This Month"
            value={String(stats.thisMonthInvoices)}
            icon="calendar-month-outline"
            tone="info"
          />
        </View>

        <View style={[styles.statRow, { gap: spacing.md }]}>
          <StatTile
            label="Total Sales"
            value={formatCompactCurrency(stats.totalSales)}
            icon="chart-line"
            tone="success"
          />
          <StatTile
            label="Paid"
            value={formatCompactCurrency(stats.paidAmount)}
            icon="check-decagram-outline"
            tone="success"
          />
        </View>

        <View style={[styles.statRow, { gap: spacing.md }]}>
          <StatTile
            label="Pending"
            value={formatCompactCurrency(stats.pendingAmount)}
            icon="clock-alert-outline"
            tone="warning"
          />
          <StatTile
            label="Drafts"
            value={String(stats.draftCount)}
            icon="file-edit-outline"
            tone="danger"
          />
        </View>
      </View>

      <Text
        style={[
          typography.micro,
          { color: colors.textMuted, paddingHorizontal: spacing.lg, textTransform: 'uppercase' },
        ]}
      >
        Quick actions
      </Text>

      <View style={[styles.actionsRow, { padding: spacing.lg, paddingTop: spacing.sm, gap: spacing.md }]}>
        {quickActions.map((action) => (
          <Pressable
            key={action.label}
            onPress={action.onPress}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            style={({ pressed }) => [
              styles.action,
              {
                backgroundColor: colors.surface,
                borderRadius: radius.lg,
                paddingVertical: spacing.md,
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: colors.border,
              },
              pressed && { opacity: 0.8 },
            ]}
          >
            <MaterialCommunityIcons name={action.icon} size={22} color={colors.primary} />
            <Text style={[typography.caption, { color: colors.text, marginTop: 5 }]}>{action.label}</Text>
          </Pressable>
        ))}
      </View>

      <View style={[styles.sectionHeader, { paddingHorizontal: spacing.lg, marginTop: spacing.sm }]}>
        <Text style={[typography.micro, { color: colors.textMuted, textTransform: 'uppercase' }]}>
          Recent invoices
        </Text>
        {invoices.length > 0 ? (
          <Pressable
            onPress={() => navigation.navigate('Invoices')}
            accessibilityRole="button"
            accessibilityLabel="See all invoices"
            hitSlop={8}
          >
            <Text style={[typography.label, { color: colors.primary }]}>See all</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
        {recent.length === 0 ? (
          <EmptyState
            icon="file-document-outline"
            title="No invoices yet"
            message={
              customerCount === 0
                ? 'Add a customer first, then raise your first invoice.'
                : 'Your invoices will appear here once you create one.'
            }
            actionLabel="Create Invoice"
            onAction={createInvoice}
          />
        ) : (
          recent.map((invoice) => (
            <InvoiceListCard
              key={invoice.id}
              invoice={invoice}
              onPress={() => navigation.navigate('InvoiceDetail', { invoiceId: invoice.id })}
            />
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  statRow: { flexDirection: 'row' },
  actionsRow: { flexDirection: 'row' },
  action: { flex: 1, alignItems: 'center' },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
