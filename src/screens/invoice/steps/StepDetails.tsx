import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { KEYBOARD_BOTTOM_OFFSET } from '@/theme/tokens';
import { InputField } from '@/components/common/InputField';
import { DateInput } from '@/components/common/DateInput';
import { useTheme } from '@/theme/ThemeProvider';
import type { Invoice } from '@/types/models';

interface StepDetailsProps {
  draft: Invoice;
  errors: Partial<Record<string, string>>;
  onPatch: (patch: Partial<Invoice>) => void;
}

/** Step 2: the document's own identity -- number, dates, place of supply. */
export function StepDetails({ draft, errors, onPatch }: StepDetailsProps) {
  const { colors, spacing, typography } = useTheme();

  return (
    <KeyboardAwareScrollView
      contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}
      keyboardShouldPersistTaps="handled"
      bottomOffset={KEYBOARD_BOTTOM_OFFSET}
    >
      <Text style={[typography.heading, { color: colors.text }]}>Invoice details</Text>
      <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2, marginBottom: spacing.lg }]}>
        The number was generated for you from your settings, but you can change it.
      </Text>

      <InputField
        label="Invoice Number"
        required
        value={draft.invoiceNumber}
        onChangeText={(value) => onPatch({ invoiceNumber: value })}
        error={errors.invoiceNumber}
        autoCapitalize="characters"
        autoCorrect={false}
      />

      <DateInput
        label="Invoice Date"
        required
        value={draft.invoiceDate}
        onChange={(value) => onPatch({ invoiceDate: value })}
        error={errors.invoiceDate}
      />

      <DateInput
        label="Due Date"
        value={draft.dueDate}
        onChange={(value) => onPatch({ dueDate: value })}
        error={errors.dueDate}
        placeholder="Optional"
      />

      <View
        style={{
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: colors.border,
          marginBottom: spacing.lg,
        }}
      />

      <InputField
        label="Place of Supply"
        value={draft.placeOfSupply ?? ''}
        onChangeText={(value) => onPatch({ placeOfSupply: value })}
        placeholder="Thanjavur"
        hint="Printed on the invoice; also used to suggest CGST+SGST or IGST"
      />

      <InputField
        label="Notes"
        value={draft.notes ?? ''}
        onChangeText={(value) => onPatch({ notes: value })}
        placeholder="Payment terms or any note for the customer"
        multiline
      />

      <View style={{ height: spacing.lg }} />
    </KeyboardAwareScrollView>
  );
}
