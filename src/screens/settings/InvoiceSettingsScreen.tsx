import React, { useCallback, useMemo } from 'react';
import { Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { KEYBOARD_BOTTOM_OFFSET } from '@/theme/tokens';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AppHeader } from '@/components/common/AppHeader';
import { FormField } from '@/components/common/FormField';
import { SelectInput } from '@/components/common/SelectInput';
import { GstRateInput } from '@/components/common/GstRateInput';
import { Card } from '@/components/common/Card';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { Screen, SectionTitle, StickyActionBar } from '@/components/common/Layout';
import { useToast } from '@/components/common/Toast';
import { useTheme } from '@/theme/ThemeProvider';
import { useSettingsStore } from '@/store/settingsStore';
import { useInvoiceStore } from '@/store/invoiceStore';
import {
  blankToUndefined,
  invoiceSettingsSchema,
  parseNumericInput,
  type InvoiceSettingsFormValues,
} from '@/models/schemas';
import { formatInvoiceNumber, nextSequence } from '@/services/invoiceNumberService';
import { GST_TYPE_LABELS } from '@/constants/gst';
import type { GstType } from '@/types/models';
import type { RootStackScreenProps } from '@/types/navigation';

export function InvoiceSettingsScreen({ navigation }: RootStackScreenProps<'InvoiceSettings'>) {
  const { colors, spacing, typography } = useTheme();
  const toast = useToast();

  const settings = useSettingsStore((state) => state.settings);
  const updateSettings = useSettingsStore((state) => state.updateSettings);
  const invoices = useInvoiceStore((state) => state.invoices);

  const defaultValues = useMemo<InvoiceSettingsFormValues>(
    () => ({
      invoicePrefix: settings.invoicePrefix,
      startingNumber: String(settings.startingNumber),
      numberPadding: String(settings.numberPadding),
      defaultGstRate: String(settings.defaultGstRate),
      defaultPaymentTerms: settings.defaultPaymentTerms ?? '',
      defaultPlaceOfSupply: settings.defaultPlaceOfSupply ?? '',
    }),
    [settings],
  );

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<InvoiceSettingsFormValues>({
    resolver: zodResolver(invoiceSettingsSchema),
    defaultValues,
    mode: 'onBlur',
  });

  const watched = useWatch({ control });

  // Show the number the next invoice would actually get, using the same service
  // that mints it, so the preview can never disagree with reality.
  const previewNumber = useMemo(() => {
    const candidate = {
      ...settings,
      invoicePrefix: watched.invoicePrefix?.trim() || settings.invoicePrefix,
      startingNumber: parseNumericInput(watched.startingNumber, settings.startingNumber),
      numberPadding: parseNumericInput(watched.numberPadding, settings.numberPadding),
    };
    try {
      return formatInvoiceNumber(nextSequence(candidate, invoices), candidate);
    } catch {
      return '—';
    }
  }, [invoices, settings, watched.invoicePrefix, watched.numberPadding, watched.startingNumber]);

  const onSubmit = useCallback(
    async (values: InvoiceSettingsFormValues) => {
      try {
        await updateSettings({
          invoicePrefix: values.invoicePrefix.trim().toUpperCase(),
          startingNumber: parseNumericInput(values.startingNumber, 1),
          numberPadding: parseNumericInput(values.numberPadding, 4),
          defaultGstRate: parseNumericInput(values.defaultGstRate, 18),
          defaultPaymentTerms: blankToUndefined(values.defaultPaymentTerms),
          defaultPlaceOfSupply: blankToUndefined(values.defaultPlaceOfSupply),
        });
        toast.show('Settings saved', 'success');
        navigation.goBack();
      } catch (error) {
        toast.showError(error, 'Settings could not be saved.');
      }
    },
    [navigation, toast, updateSettings],
  );

  return (
    <Screen>
      <AppHeader title="Invoice Settings" onBack={() => navigation.goBack()} />
        <KeyboardAwareScrollView
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}
          keyboardShouldPersistTaps="handled"
          bottomOffset={KEYBOARD_BOTTOM_OFFSET}
        >
          <Card style={{ marginBottom: spacing.lg }}>
            <Text style={[typography.micro, { color: colors.textMuted, textTransform: 'uppercase' }]}>
              Next invoice number
            </Text>
            <Text style={[typography.title, { color: colors.primary, marginTop: 2 }]}>
              {previewNumber}
            </Text>
            <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]}>
              Numbers continue past the highest one already used, so deleting an invoice never
              reissues its number.
            </Text>
          </Card>

          <FormField
            control={control}
            name="invoicePrefix"
            label="Invoice Prefix"
            placeholder="Leave blank for plain numbers"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={10}
            hint="Leave blank to number invoices plainly (19, 20). Or use INV, BILL, MVN."
          />
          <FormField
            control={control}
            name="startingNumber"
            label="Starting Number"
            required
            placeholder="1"
            keyboardType="number-pad"
          />
          <FormField
            control={control}
            name="numberPadding"
            label="Number Padding"
            required
            placeholder="4"
            keyboardType="number-pad"
            hint="With no prefix: 1 gives 19, 4 gives 0019"
          />

          <SectionTitle title="Defaults for new invoices" />
          <View style={{ height: spacing.sm }} />

          <Controller
            control={control}
            name="defaultGstRate"
            render={({ field: { value, onChange }, fieldState: { error } }) => (
              <GstRateInput
                label="Default GST Rate"
                value={parseNumericInput(value, 18)}
                onChange={(next) => onChange(String(next))}
                error={error?.message}
              />
            )}
          />

          <SelectInput
            label="Default GST Type"
            value={settings.defaultGstType}
            options={(Object.keys(GST_TYPE_LABELS) as GstType[]).map((value) => ({
              value,
              label: GST_TYPE_LABELS[value],
            }))}
            onChange={(value) => void updateSettings({ defaultGstType: value })}
            hint="Saved immediately. New invoices still auto-detect from the GSTIN state codes."
          />

          <FormField
            control={control}
            name="defaultPlaceOfSupply"
            label="Default Place of Supply"
            placeholder="Thanjavur"
          />
          <FormField
            control={control}
            name="defaultPaymentTerms"
            label="Default Payment Terms"
            placeholder="Payment due within 30 days"
            multiline
            hint="Printed in the Notes section of new invoices"
          />

          <View style={{ height: spacing.lg }} />
        </KeyboardAwareScrollView>

        <StickyActionBar>
          <SecondaryButton label="Cancel" onPress={() => navigation.goBack()} style={{ flex: 1 }} />
          <PrimaryButton
            label="Save Settings"
            icon="check"
            onPress={handleSubmit(onSubmit)}
            loading={isSubmitting}
            style={{ flex: 1.4 }}
          />
        </StickyActionBar>
    </Screen>
  );
}
