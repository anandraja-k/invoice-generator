import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { TabNavigator } from '@/navigation/TabNavigator';
import { CreateInvoiceScreen } from '@/screens/invoice/CreateInvoiceScreen';
import { InvoiceItemEditorScreen } from '@/screens/invoice/InvoiceItemEditorScreen';
import { InvoiceDetailScreen } from '@/screens/invoice/InvoiceDetailScreen';
import { InvoicePreviewScreen } from '@/screens/invoice/InvoicePreviewScreen';
import { CustomerFormScreen } from '@/screens/customer/CustomerFormScreen';
import { ProductFormScreen } from '@/screens/product/ProductFormScreen';
import { BusinessProfileScreen } from '@/screens/settings/BusinessProfileScreen';
import { InvoiceSettingsScreen } from '@/screens/settings/InvoiceSettingsScreen';
import { TemplateScreen } from '@/screens/settings/TemplateScreen';
import type { RootStackParamList } from '@/types/navigation';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Screens are pushed over the tab shell rather than nested inside a tab, so the
 * tab bar is hidden while building an invoice and the flow keeps the full screen.
 */
export function RootNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs" component={TabNavigator} />
      <Stack.Screen name="CreateInvoice" component={CreateInvoiceScreen} />
      <Stack.Screen
        name="InvoiceItemEditor"
        component={InvoiceItemEditorScreen}
        options={{ presentation: 'modal' }}
      />
      <Stack.Screen name="InvoiceDetail" component={InvoiceDetailScreen} />
      <Stack.Screen name="InvoicePreview" component={InvoicePreviewScreen} />
      <Stack.Screen
        name="CustomerForm"
        component={CustomerFormScreen}
        options={{ presentation: 'modal' }}
      />
      <Stack.Screen
        name="ProductForm"
        component={ProductFormScreen}
        options={{ presentation: 'modal' }}
      />
      <Stack.Screen name="BusinessProfile" component={BusinessProfileScreen} />
      <Stack.Screen name="InvoiceSettings" component={InvoiceSettingsScreen} />
      <Stack.Screen name="Templates" component={TemplateScreen} />
    </Stack.Navigator>
  );
}
