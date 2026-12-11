import React, { useCallback, useMemo } from 'react';
import { View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { KEYBOARD_BOTTOM_OFFSET } from '@/theme/tokens';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AppHeader } from '@/components/common/AppHeader';
import { FormField } from '@/components/common/FormField';
import { CurrencyInput } from '@/components/common/CurrencyInput';
import { SelectInput } from '@/components/common/SelectInput';
import { GstRateInput } from '@/components/common/GstRateInput';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { Screen, StickyActionBar } from '@/components/common/Layout';
import { useTheme } from '@/theme/ThemeProvider';
import { useProductStore } from '@/store/productStore';
import { useToast } from '@/components/common/Toast';
import {
  blankToUndefined,
  parseNumericInput,
  productSchema,
  type ProductFormValues,
} from '@/models/schemas';
import { createEmptyProduct } from '@/models/factories';
import { UNIT_OPTIONS } from '@/constants/gst';
import type { Product } from '@/types/models';
import type { RootStackScreenProps } from '@/types/navigation';

export function ProductFormScreen({ navigation, route }: RootStackScreenProps<'ProductForm'>) {
  const { spacing } = useTheme();
  const toast = useToast();

  const productId = route.params?.productId;
  const existing = useProductStore((state) => state.products.find((p) => p.id === productId));
  const addProduct = useProductStore((state) => state.addProduct);
  const editProduct = useProductStore((state) => state.editProduct);

  const defaultValues = useMemo<ProductFormValues>(
    () => ({
      name: existing?.name ?? '',
      description: existing?.description ?? '',
      unit: existing?.unit ?? 'Nos',
      defaultRate: existing?.defaultRate !== undefined ? String(existing.defaultRate) : '',
      hsnCode: existing?.hsnCode ?? '',
      gstRate: String(existing?.gstRate ?? 18),
    }),
    [existing],
  );

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues,
    mode: 'onBlur',
  });

  const onSubmit = useCallback(
    async (values: ProductFormValues) => {
      const product: Product = {
        ...(existing ?? createEmptyProduct()),
        name: values.name.trim(),
        description: blankToUndefined(values.description),
        unit: blankToUndefined(values.unit),
        defaultRate: parseNumericInput(values.defaultRate, 0),
        hsnCode: blankToUndefined(values.hsnCode),
        gstRate: parseNumericInput(values.gstRate, 0),
      };

      try {
        if (existing) {
          await editProduct(product);
          toast.show('Item updated', 'success');
        } else {
          await addProduct(product);
          toast.show('Item added', 'success');
        }
        navigation.goBack();
      } catch (error) {
        toast.showError(error, 'The item could not be saved.');
      }
    },
    [addProduct, editProduct, existing, navigation, toast],
  );

  return (
    <Screen>
      <AppHeader title={existing ? 'Edit Item' : 'New Item'} onBack={() => navigation.goBack()} />
        <KeyboardAwareScrollView
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}
          keyboardShouldPersistTaps="handled"
          bottomOffset={KEYBOARD_BOTTOM_OFFSET}
        >
          <FormField
            control={control}
            name="name"
            label="Item Name"
            required
            placeholder="3 x 2"
          />
          <FormField
            control={control}
            name="description"
            label="Description"
            placeholder="Optional"
            multiline
          />

          <Controller
            control={control}
            name="defaultRate"
            render={({ field: { value, onChange }, fieldState: { error } }) => (
              <CurrencyInput
                label="Default Rate"
                value={value ?? ''}
                onChangeValue={onChange}
                error={error?.message}
                hint="Pre-filled when this item is added to an invoice"
              />
            )}
          />

          <Controller
            control={control}
            name="unit"
            render={({ field: { value, onChange }, fieldState: { error } }) => (
              <SelectInput
                label="Unit"
                value={value ?? 'Nos'}
                options={UNIT_OPTIONS.map((unit) => ({ value: unit, label: unit }))}
                onChange={onChange}
                error={error?.message}
              />
            )}
          />

          <FormField control={control} name="hsnCode" label="HSN / SAC Code" placeholder="Optional" />

          <Controller
            control={control}
            name="gstRate"
            render={({ field: { value, onChange }, fieldState: { error } }) => (
              <GstRateInput
                value={parseNumericInput(value, 18)}
                onChange={(next) => onChange(String(next))}
                error={error?.message}
                hint="Used to suggest the invoice GST rate"
              />
            )}
          />

          <View style={{ height: spacing.lg }} />
        </KeyboardAwareScrollView>

        <StickyActionBar>
          <SecondaryButton label="Cancel" onPress={() => navigation.goBack()} style={{ flex: 1 }} />
          <PrimaryButton
            label={existing ? 'Save Changes' : 'Add Item'}
            icon="check"
            onPress={handleSubmit(onSubmit)}
            loading={isSubmitting}
            style={{ flex: 1.4 }}
          />
        </StickyActionBar>
    </Screen>
  );
}
