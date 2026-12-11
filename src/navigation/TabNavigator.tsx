import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { DashboardScreen } from '@/screens/dashboard/DashboardScreen';
import { InvoiceListScreen } from '@/screens/invoice/InvoiceListScreen';
import { CustomerListScreen } from '@/screens/customer/CustomerListScreen';
import { ProductListScreen } from '@/screens/product/ProductListScreen';
import { SettingsScreen } from '@/screens/settings/SettingsScreen';
import type { TabParamList } from '@/types/navigation';

const Tab = createBottomTabNavigator<TabParamList>();

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

const ICONS: Record<keyof TabParamList, { active: IconName; inactive: IconName }> = {
  Home: { active: 'view-dashboard', inactive: 'view-dashboard-outline' },
  Invoices: { active: 'file-document', inactive: 'file-document-outline' },
  Customers: { active: 'account-group', inactive: 'account-group-outline' },
  Products: { active: 'package-variant-closed', inactive: 'package-variant-closed' },
  Settings: { active: 'cog', inactive: 'cog-outline' },
};

export function TabNavigator() {
  const { colors, typography } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        // Reclaim the space for the keyboard rather than stacking the tab bar on it.
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSubtle,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          // Android draws edge-to-edge, so the tab bar absorbs the gesture-bar inset.
          height: 56 + insets.bottom,
          paddingBottom: insets.bottom + 4,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: typography.micro.fontSize, fontWeight: '600' },
        tabBarIcon: ({ focused, color, size }) => (
          <MaterialCommunityIcons
            name={focused ? ICONS[route.name].active : ICONS[route.name].inactive}
            size={size ?? 22}
            color={color}
          />
        ),
      })}
    >
      <Tab.Screen name="Home" component={DashboardScreen} options={{ title: 'Home' }} />
      <Tab.Screen name="Invoices" component={InvoiceListScreen} options={{ title: 'Invoices' }} />
      <Tab.Screen name="Customers" component={CustomerListScreen} options={{ title: 'Customers' }} />
      <Tab.Screen name="Products" component={ProductListScreen} options={{ title: 'Items' }} />
      <Tab.Screen name="Settings" component={SettingsScreen} options={{ title: 'Settings' }} />
    </Tab.Navigator>
  );
}
