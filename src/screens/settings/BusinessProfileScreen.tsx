import React, { useCallback, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { KEYBOARD_BOTTOM_OFFSET } from '@/theme/tokens';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppHeader } from '@/components/common/AppHeader';
import { FormField } from '@/components/common/FormField';
import { PrimaryButton, SecondaryButton, TextButton } from '@/components/common/Buttons';
import { Screen, SectionTitle, StickyActionBar } from '@/components/common/Layout';
import { useToast } from '@/components/common/Toast';
import { useFieldChain } from '@/hooks/useFieldChain';
import { useTheme } from '@/theme/ThemeProvider';
import { useBusinessStore } from '@/store/businessStore';
import {
  blankToUndefined,
  businessProfileSchema,
  type BusinessProfileFormValues,
} from '@/models/schemas';
import { createEmptyBusinessProfile } from '@/models/factories';
import { deleteStoredImage, pickAndStoreImage } from '@/services/imageService';
import { normaliseGstin } from '@/utils/validators';
import type { BusinessProfile } from '@/types/models';
import type { RootStackScreenProps } from '@/types/navigation';

export function BusinessProfileScreen({ navigation }: RootStackScreenProps<'BusinessProfile'>) {
  const { colors, spacing, typography } = useTheme();
  const toast = useToast();

  const profile = useBusinessStore((state) => state.profile);
  const saveProfile = useBusinessStore((state) => state.saveProfile);

  const [logoUri, setLogoUri] = useState(profile?.logoUri);
  const [signatureUri, setSignatureUri] = useState(profile?.signatureUri);

  const defaultValues = useMemo<BusinessProfileFormValues>(
    () => ({
      businessName: profile?.businessName ?? '',
      subtitle: profile?.subtitle ?? '',
      address: profile?.address ?? '',
      city: profile?.city ?? '',
      district: profile?.district ?? '',
      state: profile?.state ?? '',
      pincode: profile?.pincode ?? '',
      phone: profile?.phone ?? '',
      alternatePhone: profile?.alternatePhone ?? '',
      email: profile?.email ?? '',
      gstin: profile?.gstin ?? '',
      pan: profile?.pan ?? '',
      bankAccountHolderName: profile?.bankDetails?.accountHolderName ?? '',
      bankName: profile?.bankDetails?.bankName ?? '',
      bankAccountNumber: profile?.bankDetails?.accountNumber ?? '',
      bankIfsc: profile?.bankDetails?.ifsc ?? '',
      bankBranch: profile?.bankDetails?.branch ?? '',
    }),
    [profile],
  );

  const CHAIN = [
    'businessName', 'subtitle', 'address', 'city', 'district', 'state', 'pincode',
    'phone', 'alternatePhone', 'email', 'gstin', 'pan',
    'bankAccountHolderName', 'bankName', 'bankAccountNumber', 'bankIfsc', 'bankBranch',
  ] as const;

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<BusinessProfileFormValues>({
    resolver: zodResolver(businessProfileSchema),
    defaultValues,
    mode: 'onBlur',
  });

  const { fieldProps } = useFieldChain(CHAIN);

  const pickImage = useCallback(
    async (kind: 'logo' | 'signature') => {
      try {
        const uri = await pickAndStoreImage(kind);
        if (!uri) return;
        if (kind === 'logo') setLogoUri(uri);
        else setSignatureUri(uri);
      } catch (error) {
        toast.showError(error, 'That image could not be added.');
      }
    },
    [toast],
  );

  const removeImage = useCallback(async (kind: 'logo' | 'signature', uri?: string) => {
    await deleteStoredImage(uri);
    if (kind === 'logo') setLogoUri(undefined);
    else setSignatureUri(undefined);
  }, []);

  const onSubmit = useCallback(
    async (values: BusinessProfileFormValues) => {
      // The bank block only gets stored when it is complete enough to print.
      const hasBank =
        Boolean(values.bankName.trim()) && Boolean(values.bankAccountNumber.trim());

      const next: BusinessProfile = {
        ...(profile ?? createEmptyBusinessProfile()),
        businessName: values.businessName.trim(),
        subtitle: blankToUndefined(values.subtitle),
        address: values.address.trim(),
        city: blankToUndefined(values.city),
        district: blankToUndefined(values.district),
        state: blankToUndefined(values.state),
        pincode: blankToUndefined(values.pincode),
        phone: values.phone.trim(),
        alternatePhone: blankToUndefined(values.alternatePhone),
        email: blankToUndefined(values.email),
        gstin: values.gstin.trim() ? normaliseGstin(values.gstin) : undefined,
        pan: blankToUndefined(values.pan)?.toUpperCase(),
        logoUri,
        signatureUri,
        bankDetails: hasBank
          ? {
              accountHolderName:
                blankToUndefined(values.bankAccountHolderName) ?? values.businessName.trim(),
              bankName: values.bankName.trim(),
              accountNumber: values.bankAccountNumber.trim(),
              ifsc: values.bankIfsc.trim().toUpperCase(),
              branch: blankToUndefined(values.bankBranch),
            }
          : undefined,
      };

      try {
        await saveProfile(next);
        toast.show('Business profile saved', 'success');
        navigation.goBack();
      } catch (error) {
        toast.showError(error, 'The profile could not be saved.');
      }
    },
    [logoUri, navigation, profile, saveProfile, signatureUri, toast],
  );

  return (
    <Screen>
      <AppHeader title="Business Profile" onBack={() => navigation.goBack()} />
        <KeyboardAwareScrollView
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}
          keyboardShouldPersistTaps="handled"
          bottomOffset={KEYBOARD_BOTTOM_OFFSET}
        >
          <View style={[styles.brandingRow, { gap: spacing.lg, marginBottom: spacing.lg }]}>
            <BrandingSlot
              label="Logo"
              uri={logoUri}
              icon="image-outline"
              onPick={() => pickImage('logo')}
              onRemove={() => removeImage('logo', logoUri)}
            />
            <BrandingSlot
              label="Signature"
              uri={signatureUri}
              icon="draw"
              onPick={() => pickImage('signature')}
              onRemove={() => removeImage('signature', signatureUri)}
            />
          </View>

          <FormField
            control={control}
            name="businessName"
            label="Business Name"
            required
            placeholder="MAGAMU VADAGAI NILAYAM"
            autoCapitalize="characters"
          
            {...fieldProps('businessName')}
          />
          <FormField
            control={control}
            name="subtitle"
            label="Subtitle"
            placeholder="Vadagai Nilayam"
            hint="Printed in brackets under the business name"
          
            {...fieldProps('subtitle')}
          />

          <SectionTitle title="Address" />
          <View style={{ height: spacing.sm }} />

          <FormField
            control={control}
            name="address"
            label="Address"
            required
            placeholder="No.525, Mela Street, Sengipatti"
            multiline
          />
          <FormField control={control} name="city" label="City" placeholder="Sengipatti" 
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
            placeholder="613402"
            keyboardType="number-pad"
            maxLength={6}
          
            {...fieldProps('pincode')}
          />

          <SectionTitle title="Contact" />
          <View style={{ height: spacing.sm }} />

          <FormField
            control={control}
            name="phone"
            label="Phone"
            required
            placeholder="7094371454"
            keyboardType="phone-pad"
          
            {...fieldProps('phone')}
          />
          <FormField
            control={control}
            name="alternatePhone"
            label="Alternate Phone"
            placeholder="Optional"
            keyboardType="phone-pad"
          
            {...fieldProps('alternatePhone')}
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

          <SectionTitle title="Tax details" />
          <View style={{ height: spacing.sm }} />

          <FormField
            control={control}
            name="gstin"
            label="GSTIN"
            placeholder="33CWLPG9836K1ZZ"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={17}
          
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

          <SectionTitle title="Bank details" />
          <Text
            style={[
              typography.caption,
              { color: colors.textSubtle, paddingHorizontal: 0, marginBottom: spacing.md },
            ]}
          >
            Printed at the bottom of the invoice so customers know where to pay.
          </Text>

          <FormField
            control={control}
            name="bankAccountHolderName"
            label="Account Holder Name"
            placeholder="MAGAMU VADAGAI NILAYAM"
            autoCapitalize="characters"
          
            {...fieldProps('bankAccountHolderName')}
          />
          <FormField control={control} name="bankName" label="Bank Name" placeholder="City Union Bank" 
            {...fieldProps('bankName')}
          />
          <FormField
            control={control}
            name="bankAccountNumber"
            label="Account Number"
            placeholder="510909010175147"
            keyboardType="number-pad"
          
            {...fieldProps('bankAccountNumber')}
          />
          <FormField
            control={control}
            name="bankIfsc"
            label="IFSC Code"
            placeholder="CIUB0000538"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={11}
          
            {...fieldProps('bankIfsc')}
          />
          <FormField control={control} name="bankBranch" label="Branch" placeholder="Optional" 
            {...fieldProps('bankBranch')}
          />

          <View style={{ height: spacing.lg }} />
        </KeyboardAwareScrollView>

        <StickyActionBar>
          <SecondaryButton label="Cancel" onPress={() => navigation.goBack()} style={{ flex: 1 }} />
          <PrimaryButton
            label="Save Profile"
            icon="check"
            onPress={handleSubmit(onSubmit)}
            loading={isSubmitting}
            style={{ flex: 1.4 }}
          />
        </StickyActionBar>
    </Screen>
  );
}

function BrandingSlot({
  label,
  uri,
  icon,
  onPick,
  onRemove,
}: {
  label: string;
  uri?: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  onPick: () => void;
  onRemove: () => void;
}) {
  const { colors, spacing, typography, radius } = useTheme();

  return (
    <View style={{ flex: 1 }}>
      <Text style={[typography.label, { color: colors.textMuted, marginBottom: spacing.xs }]}>
        {label}
      </Text>
      <Pressable
        onPress={onPick}
        accessibilityRole="button"
        accessibilityLabel={uri ? `Change ${label.toLowerCase()}` : `Add ${label.toLowerCase()}`}
        style={({ pressed }) => [
          styles.slot,
          {
            borderColor: colors.border,
            borderRadius: radius.md,
            backgroundColor: colors.surface,
          },
          pressed && { backgroundColor: colors.surfaceSunken },
        ]}
      >
        {uri ? (
          <Image source={{ uri }} style={styles.slotImage} resizeMode="contain" />
        ) : (
          <>
            <MaterialCommunityIcons name={icon} size={24} color={colors.textSubtle} />
            <Text style={[typography.caption, { color: colors.textSubtle, marginTop: 4 }]}>
              Tap to add
            </Text>
          </>
        )}
      </Pressable>
      {uri ? (
        <View style={{ alignItems: 'center' }}>
          <TextButton label="Remove" icon="close" tone="danger" onPress={onRemove} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  brandingRow: { flexDirection: 'row' },
  slot: {
    height: 96,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  slotImage: { width: '100%', height: '100%' },
});
