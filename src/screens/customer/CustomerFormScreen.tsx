import React, { useCallback, useMemo } from 'react';
import { View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { KEYBOARD_BOTTOM_OFFSET } from '@/theme/tokens';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AppHeader } from '@/components/common/AppHeader';
import { FormField } from '@/components/common/FormField';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { Screen, SectionTitle, StickyActionBar } from '@/components/common/Layout';
import { useTheme } from '@/theme/ThemeProvider';
import { useCustomerStore } from '@/store/customerStore';
import { useToast } from '@/components/common/Toast';
import { useFieldChain } from '@/hooks/useFieldChain';
import { blankToUndefined, customerSchema, type CustomerFormValues } from '@/models/schemas';
import { createEmptyCustomer } from '@/models/factories';
import { normaliseGstin } from '@/utils/validators';
import type { Customer } from '@/types/models';
import type { RootStackScreenProps } from '@/types/navigation';

export function CustomerFormScreen({ navigation, route }: RootStackScreenProps<'CustomerForm'>) {
  const { spacing } = useTheme();
  const toast = useToast();

  const customerId = route.params?.customerId;
  const existing = useCustomerStore((state) => state.customers.find((c) => c.id === customerId));
  const addCustomer = useCustomerStore((state) => state.addCustomer);
  const editCustomer = useCustomerStore((state) => state.editCustomer);

  const defaultValues = useMemo<CustomerFormValues>(
    () => ({
      name: existing?.name ?? '',
      contactPerson: existing?.contactPerson ?? '',
      phone: existing?.phone ?? '',
      email: existing?.email ?? '',
      address: existing?.address ?? '',
      city: existing?.city ?? '',
      district: existing?.district ?? '',
      state: existing?.state ?? '',
      pincode: existing?.pincode ?? '',
      gstin: existing?.gstin ?? '',
      pan: existing?.pan ?? '',
      placeOfSupply: existing?.placeOfSupply ?? '',
    }),
    [existing],
  );

  const CHAIN = [
    'name', 'contactPerson', 'phone', 'email', 'address',
    'city', 'district', 'state', 'pincode', 'gstin', 'pan', 'placeOfSupply',
  ] as const;

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues,
    mode: 'onBlur',
  });

  const { fieldProps } = useFieldChain(CHAIN);

  const onSubmit = useCallback(
    async (values: CustomerFormValues) => {
      const customer: Customer = {
        ...(existing ?? createEmptyCustomer()),
        name: values.name.trim(),
        contactPerson: blankToUndefined(values.contactPerson),
        phone: blankToUndefined(values.phone),
        email: blankToUndefined(values.email),
        address: values.address.trim(),
        city: blankToUndefined(values.city),
        district: blankToUndefined(values.district),
        state: blankToUndefined(values.state),
        pincode: blankToUndefined(values.pincode),
        gstin: values.gstin.trim() ? normaliseGstin(values.gstin) : undefined,
        pan: blankToUndefined(values.pan)?.toUpperCase(),
        placeOfSupply: blankToUndefined(values.placeOfSupply),
      };

      try {
        if (existing) {
          await editCustomer(customer);
          toast.show('Customer updated', 'success');
        } else {
          await addCustomer(customer);
          toast.show('Customer added', 'success');
        }
        navigation.goBack();
      } catch (error) {
        toast.showError(error, 'The customer could not be saved.');
      }
    },
    [addCustomer, editCustomer, existing, navigation, toast],
  );

  return (
    <Screen>
      <AppHeader
        title={existing ? 'Edit Customer' : 'New Customer'}
        onBack={() => navigation.goBack()}
      />
        <KeyboardAwareScrollView
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}
          keyboardShouldPersistTaps="handled"
          bottomOffset={KEYBOARD_BOTTOM_OFFSET}
        >
          <FormField
            control={control}
            name="name"
            label="Customer Name"
            required
            placeholder="TAMILARASAN CONTRACTOR"
            autoCapitalize="characters"
          
            {...fieldProps('name')}
          />
          <FormField
            control={control}
            name="contactPerson"
            label="Contact Person"
            placeholder="Optional"
          
            {...fieldProps('contactPerson')}
          />
          <FormField
            control={control}
            name="phone"
            label="Phone"
            placeholder="9876543210"
            keyboardType="phone-pad"
          
            {...fieldProps('phone')}
          />
          <FormField
            control={control}
            name="email"
            label="Email"
            placeholder="Optional"
            keyboardType="email-address"
            autoCapitalize="none"
          
            {...fieldProps('email')}
          />

          <View style={{ height: spacing.xs }} />
          <SectionTitle title="Address" />
          <View style={{ height: spacing.sm }} />

          <FormField
            control={control}
            name="address"
            label="Address"
            required
            placeholder="349, Middle Street, Thalavapalayam"
            multiline
          />
          <FormField control={control} name="city" label="City" placeholder="Optional" 
            {...fieldProps('city')}
          />
          <FormField control={control} name="district" label="District" placeholder="Thanjavur" 
            {...fieldProps('district')}
          />
          <FormField control={control} name="state" label="State" placeholder="Tamil Nadu" 
            {...fieldProps('state')}
          />
          <FormField
            control={control}
            name="pincode"
            label="Pincode"
            placeholder="613501"
            keyboardType="number-pad"
            maxLength={6}
          
            {...fieldProps('pincode')}
          />

          <View style={{ height: spacing.xs }} />
          <SectionTitle title="Tax details" />
          <View style={{ height: spacing.sm }} />

          <FormField
            control={control}
            name="gstin"
            label="GSTIN"
            placeholder="33AHYPT2162M1ZL"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={17}
            hint="Leave blank for unregistered customers"
          
            {...fieldProps('gstin')}
          />
          <FormField
            control={control}
            name="pan"
            label="PAN"
            placeholder="Optional"
            autoCapitalize="characters"
            maxLength={10}
          
            {...fieldProps('pan')}
          />
          <FormField
            control={control}
            name="placeOfSupply"
            label="Place of Supply"
            placeholder="Thanjavur"
            hint="Printed on the invoice and used to decide CGST+SGST or IGST"
          
            {...fieldProps('placeOfSupply')}
          />
        </KeyboardAwareScrollView>

        <StickyActionBar>
          <SecondaryButton
            label="Cancel"
            onPress={() => navigation.goBack()}
            style={{ flex: 1 }}
          />
          <PrimaryButton
            label={existing ? 'Save Changes' : 'Add Customer'}
            icon="check"
            onPress={handleSubmit(onSubmit)}
            loading={isSubmitting}
            style={{ flex: 1.4 }}
          />
        </StickyActionBar>
    </Screen>
  );
}
