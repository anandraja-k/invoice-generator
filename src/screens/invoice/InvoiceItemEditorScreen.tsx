import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { KEYBOARD_BOTTOM_OFFSET } from '@/theme/tokens';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppHeader } from '@/components/common/AppHeader';
import { InputField } from '@/components/common/InputField';
import { CurrencyInput } from '@/components/common/CurrencyInput';
import { DateInput } from '@/components/common/DateInput';
import { SelectInput } from '@/components/common/SelectInput';
import { Card } from '@/components/common/Card';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { Screen, StickyActionBar } from '@/components/common/Layout';
import { useTheme } from '@/theme/ThemeProvider';
import { useInvoiceDraftStore } from '@/store/invoiceDraftStore';
import { useProductStore } from '@/store/productStore';
import { useInvoiceStore } from '@/store/invoiceStore';
import { useToast } from '@/components/common/Toast';
import { createEmptyItem } from '@/models/factories';
import { invoiceItemSchema, parseNumericInput, blankToUndefined } from '@/models/schemas';
import { calculateItemAmount } from '@/services/invoiceCalculationService';
import { suggestNextPeriod, type SuggestedPeriod } from '@/services/invoiceQueryService';
import { daysBetween } from '@/utils/date';
import { formatCurrency } from '@/utils/money';
import { UNIT_OPTIONS } from '@/constants/gst';
import type { CalculationType, InvoiceItem } from '@/types/models';
import type { RootStackScreenProps } from '@/types/navigation';

/** The editor keeps numbers as strings so half-typed values are not mangled. */
interface ItemForm {
  name: string;
  description: string;
  calculationType: CalculationType;
  fromDate: string;
  toDate: string;
  quantity: string;
  rate: string;
  days: string;
  unit: string;
  manualAmount: string;
  discount: string;
  remarks: string;
}

const CALC_OPTIONS: { value: CalculationType; label: string; description: string }[] = [
  { value: 'daily', label: 'Quantity × Rate × Days', description: 'Rental billing over a date range' },
  { value: 'quantity', label: 'Quantity × Rate', description: 'A straightforward sale or one-off charge' },
  { value: 'manual', label: 'Manual amount', description: 'Type the line total yourself' },
];

function toForm(item: InvoiceItem | null, defaultPeriod?: SuggestedPeriod): ItemForm {
  return {
    name: item?.name ?? '',
    description: item?.description ?? '',
    calculationType: item?.calculationType ?? 'daily',
    fromDate: item ? (item.fromDate ?? '') : (defaultPeriod?.periodFrom ?? ''),
    toDate: item ? (item.toDate ?? '') : (defaultPeriod?.periodTo ?? ''),
    quantity: item?.quantity !== undefined ? String(item.quantity) : '',
    rate: item?.rate !== undefined ? String(item.rate) : '',
    days: item?.days !== undefined ? String(item.days) : '',
    unit: item?.unit ?? 'Nos',
    manualAmount: item?.manualAmount !== undefined ? String(item.manualAmount) : '',
    discount: item?.discount !== undefined ? String(item.discount) : '',
    remarks: item?.remarks ?? '',
  };
}

/**
 * Add or edit one line.
 *
 * This is a full screen rather than a dialog on purpose: Paper's dialogs do not lift
 * for the keyboard under Android's edge-to-edge mode, and this form is mostly typing.
 */
export function InvoiceItemEditorScreen({ navigation }: RootStackScreenProps<'InvoiceItemEditor'>) {
  const { colors, spacing, typography, radius } = useTheme();
  const toast = useToast();

  const draft = useInvoiceDraftStore((state) => state.draft);
  const editingItemId = useInvoiceDraftStore((state) => state.editingItemId);
  const upsertItem = useInvoiceDraftStore((state) => state.upsertItem);

  const existing = useMemo(
    () => draft?.items.find((item) => item.id === editingItemId) ?? null,
    [draft, editingItemId],
  );

  const products = useProductStore((state) => state.products);
  const invoices = useInvoiceStore((state) => state.invoices);

  /**
   * Dates a new hire line starts with: the same as the last hire line on this invoice
   * (lines usually share a period), otherwise the day after this customer's previous
   * hire ended, up to today.
   */
  const defaultPeriod = useMemo<SuggestedPeriod | undefined>(() => {
    if (!draft) return undefined;
    const lastDaily = [...draft.items]
      .reverse()
      .find((item) => item.calculationType === 'daily' && item.fromDate && item.toDate);
    if (lastDaily?.fromDate && lastDaily.toDate) {
      return { periodFrom: lastDaily.fromDate, periodTo: lastDaily.toDate };
    }
    return suggestNextPeriod(
      invoices.filter((invoice) => invoice.id !== draft.id),
      draft.customerId,
    );
    // Only needed for the initial form state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [form, setForm] = useState<ItemForm>(() => toForm(existing, defaultPeriod));
  const [errors, setErrors] = useState<Partial<Record<keyof ItemForm, string>>>({});
  const [showProducts, setShowProducts] = useState(false);

  const set = useCallback(<K extends keyof ItemForm>(key: K, value: ItemForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  }, []);

  const setDate = useCallback((key: 'fromDate' | 'toDate', value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
  }, []);

  // Hire days are always counted (inclusively) from this line's own dates.
  const hireDays =
    form.fromDate && form.toDate && form.toDate >= form.fromDate
      ? daysBetween(form.fromDate, form.toDate)
      : 0;

  // Live preview of this line's amount, from the same engine the invoice uses.
  const preview = useMemo(
    () =>
      calculateItemAmount({
        calculationType: form.calculationType,
        quantity: parseNumericInput(form.quantity),
        rate: parseNumericInput(form.rate),
        days: hireDays,
        manualAmount: parseNumericInput(form.manualAmount),
        discount: parseNumericInput(form.discount),
      }),
    [form, hireDays],
  );

  const applyProduct = useCallback(
    (productId: string) => {
      const product = products.find((candidate) => candidate.id === productId);
      if (!product) return;
      setForm((current) => ({
        ...current,
        name: product.name,
        description: product.description ?? current.description,
        unit: product.unit ?? current.unit,
        rate: product.defaultRate !== undefined ? String(product.defaultRate) : current.rate,
      }));
      setShowProducts(false);
    },
    [products],
  );

  const save = useCallback(() => {
    const result = invoiceItemSchema.safeParse({
      name: form.name,
      description: form.description,
      calculationType: form.calculationType,
      fromDate: form.fromDate,
      toDate: form.toDate,
      quantity: form.quantity,
      rate: form.rate,
      days: form.calculationType === 'daily' ? String(hireDays) : '',
      unit: form.unit,
      manualAmount: form.manualAmount,
      discount: form.discount,
      gstRate: '',
      remarks: form.remarks,
    });

    const nextErrors: Partial<Record<keyof ItemForm, string>> = {};
    if (form.calculationType === 'daily') {
      if (!form.fromDate) nextErrors.fromDate = 'Pick the hire start date';
      if (!form.toDate) nextErrors.toDate = 'Pick the hire end date';
    }
    if (!result.success) {
      for (const issue of result.error.issues) {
        const key = issue.path[0] as keyof ItemForm | undefined;
        if (key && !nextErrors[key]) nextErrors[key] = issue.message;
      }
    }
    // A missing date already explains a zero day count.
    if (nextErrors.fromDate || nextErrors.toDate) delete nextErrors.days;

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.show('Check the highlighted fields', 'error');
      return;
    }

    setErrors({});

    const base = existing ?? createEmptyItem();
    const item: InvoiceItem = {
      ...base,
      name: form.name.trim(),
      description: blankToUndefined(form.description),
      calculationType: form.calculationType,
      fromDate: form.calculationType === 'daily' ? blankToUndefined(form.fromDate) : undefined,
      toDate: form.calculationType === 'daily' ? blankToUndefined(form.toDate) : undefined,
      quantity: parseNumericInput(form.quantity),
      rate: parseNumericInput(form.rate),
      days: form.calculationType === 'daily' ? hireDays : undefined,
      unit: blankToUndefined(form.unit),
      manualAmount:
        form.calculationType === 'manual' ? parseNumericInput(form.manualAmount) : undefined,
      discount: parseNumericInput(form.discount) || undefined,
      remarks: blankToUndefined(form.remarks),
      amount: preview.amount,
    };

    upsertItem(item);
    navigation.goBack();
  }, [existing, form, hireDays, navigation, preview.amount, toast, upsertItem]);

  return (
    <Screen>
      <AppHeader title={existing ? 'Edit Item' : 'Add Item'} onBack={() => navigation.goBack()} />
        <KeyboardAwareScrollView
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}
          keyboardShouldPersistTaps="handled"
          bottomOffset={KEYBOARD_BOTTOM_OFFSET}
        >
          {products.length > 0 ? (
            <Pressable
              onPress={() => setShowProducts((open) => !open)}
              accessibilityRole="button"
              accessibilityLabel="Pick from saved items"
              style={({ pressed }) => [
                styles.pickerRow,
                {
                  backgroundColor: colors.accentSoft,
                  borderRadius: radius.md,
                  padding: spacing.md,
                  marginBottom: spacing.lg,
                },
                pressed && { opacity: 0.85 },
              ]}
            >
              <MaterialCommunityIcons name="playlist-check" size={19} color={colors.accent} />
              <Text style={[typography.label, { color: colors.accent, flex: 1 }]}>
                Pick from saved items
              </Text>
              <MaterialCommunityIcons
                name={showProducts ? 'chevron-up' : 'chevron-down'}
                size={20}
                color={colors.accent}
              />
            </Pressable>
          ) : null}

          {showProducts ? (
            <Card style={{ marginBottom: spacing.lg }} padded={false}>
              {products.map((product) => (
                <Pressable
                  key={product.id}
                  onPress={() => applyProduct(product.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Use ${product.name}`}
                  style={({ pressed }) => [
                    {
                      padding: spacing.md,
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: colors.border,
                    },
                    pressed && { backgroundColor: colors.surfaceSunken },
                  ]}
                >
                  <Text style={[typography.body, { color: colors.text }]}>{product.name}</Text>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    {formatCurrency(product.defaultRate ?? 0)}
                    {product.unit ? ` / ${product.unit}` : ''}
                  </Text>
                </Pressable>
              ))}
            </Card>
          ) : null}

          <InputField
            label="Item Name"
            required
            value={form.name}
            onChangeText={(value) => set('name', value)}
            error={errors.name}
            placeholder="3 x 2"
          />

          <InputField
            label="Description"
            value={form.description}
            onChangeText={(value) => set('description', value)}
            placeholder="Optional"
          />

          <SelectInput
            label="How is this billed?"
            value={form.calculationType}
            options={CALC_OPTIONS}
            onChange={(value) => set('calculationType', value)}
          />

          {form.calculationType === 'daily' ? (
            <>
              <DateInput
                label="From Date"
                value={form.fromDate || undefined}
                onChange={(value) => setDate('fromDate', value)}
                error={errors.fromDate}
              />
              <DateInput
                label="To Date"
                value={form.toDate || undefined}
                onChange={(value) => setDate('toDate', value)}
                error={
                  errors.toDate ??
                  (form.fromDate && form.toDate && form.toDate < form.fromDate
                    ? 'To date cannot be before the from date'
                    : undefined)
                }
              />
              <View
                style={[
                  styles.daysRow,
                  {
                    backgroundColor: colors.primarySoft,
                    borderRadius: radius.md,
                    padding: spacing.md,
                    marginBottom: spacing.lg,
                  },
                ]}
                accessibilityLabel={`${hireDays} hire days`}
              >
                <MaterialCommunityIcons name="calendar-range" size={19} color={colors.primary} />
                <Text style={[typography.label, { color: colors.primary, flex: 1 }]}>
                  Hire days
                </Text>
                <Text style={[typography.title, { color: colors.primary }]}>{hireDays}</Text>
              </View>
            </>
          ) : null}

          {form.calculationType !== 'manual' ? (
            <>
              <CurrencyInput
                label="Quantity"
                plain
                value={form.quantity}
                onChangeValue={(value) => set('quantity', value)}
                error={errors.quantity}
                suffix={form.unit || undefined}
              />

              <SelectInput
                label="Unit"
                value={form.unit}
                options={UNIT_OPTIONS.map((unit) => ({ value: unit, label: unit }))}
                onChange={(value) => set('unit', value)}
              />

              <CurrencyInput
                label="Rate"
                value={form.rate}
                onChangeValue={(value) => set('rate', value)}
                error={errors.rate}
              />
            </>
          ) : null}

          {form.calculationType === 'manual' ? (
            <CurrencyInput
              label="Amount"
              value={form.manualAmount}
              onChangeValue={(value) => set('manualAmount', value)}
              error={errors.manualAmount}
            />
          ) : null}

          <CurrencyInput
            label="Discount on this line"
            value={form.discount}
            onChangeValue={(value) => set('discount', value)}
            error={errors.discount}
            hint="Optional, in rupees"
          />

          <InputField
            label="Remarks"
            value={form.remarks}
            onChangeText={(value) => set('remarks', value)}
            placeholder="Optional, printed in the Remarks column"
          />

          <Card>
            <Text style={[typography.micro, { color: colors.textMuted, textTransform: 'uppercase' }]}>
              Line amount
            </Text>
            <View style={[styles.amountRow, { marginTop: spacing.xs }]}>
              <Text style={[typography.caption, { color: colors.textMuted, flex: 1 }]}>
                {form.calculationType === 'daily'
                  ? `${form.quantity || 0} × ${form.rate || 0} × ${hireDays} days`
                  : form.calculationType === 'quantity'
                    ? `${form.quantity || 0} × ${form.rate || 0}`
                    : 'Manual amount'}
                {preview.discount > 0 ? ` − ${formatCurrency(preview.discount)} discount` : ''}
              </Text>
              <Text style={[typography.title, { color: colors.primary }]}>
                {formatCurrency(preview.amount)}
              </Text>
            </View>
          </Card>
        </KeyboardAwareScrollView>

        <StickyActionBar>
          <SecondaryButton label="Cancel" onPress={() => navigation.goBack()} style={{ flex: 1 }} />
          <PrimaryButton
            label={existing ? 'Save Item' : 'Add Item'}
            icon="check"
            onPress={save}
            style={{ flex: 1.4 }}
          />
        </StickyActionBar>
    </Screen>
  );
}

const styles = StyleSheet.create({
  daysRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pickerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  amountRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
});
