import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';

export type RootStackParamList = {
  Tabs: undefined;
  /** Opens the builder. With an id it edits; with `duplicateOf` it starts from a copy. */
  CreateInvoice: { invoiceId?: string; duplicateOf?: string } | undefined;
  /** Add or edit one line. The line itself lives in the draft store, not in params. */
  InvoiceItemEditor: undefined;
  InvoiceDetail: { invoiceId: string };
  InvoicePreview: { invoiceId: string };
  CustomerForm: { customerId?: string } | undefined;
  ProductForm: { productId?: string } | undefined;
  BusinessProfile: undefined;
  InvoiceSettings: undefined;
  Templates: undefined;
};

export type TabParamList = {
  Home: undefined;
  Invoices: undefined;
  Customers: undefined;
  Products: undefined;
  Settings: undefined;
};

export type RootStackScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<
  RootStackParamList,
  T
>;

export type TabScreenProps<T extends keyof TabParamList> = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, T>,
  NativeStackScreenProps<RootStackParamList>
>;

/**
 * Registers the app's routes with React Navigation's global types, so
 * `useNavigation()` is typed without passing generics at every call site.
 */
declare module '@react-navigation/native' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface RootParamList extends RootStackParamList {}
}
