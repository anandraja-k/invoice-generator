import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { KEYBOARD_BOTTOM_OFFSET } from '@/theme/tokens';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SelectInput } from '@/components/common/SelectInput';
import { GstRateInput } from '@/components/common/GstRateInput';
import { InvoiceSummary } from '@/components/invoice/InvoiceSummary';
import { Card } from '@/components/common/Card';
import { useTheme } from '@/theme/ThemeProvider';
import { GST_TYPE_LABELS } from '@/constants/gst';
import { suggestGstType } from '@/services/invoiceCalculationService';
import type { BusinessProfile, GstType, Invoice, InvoiceStatus, InvoiceTotals } from '@/types/models';

interface StepGstProps {
  draft: Invoice;
  totals: InvoiceTotals;
  business: BusinessProfile | null;
  onPatch: (patch: Partial<Invoice>) => void;
}

const STATUS_OPTIONS: { value: InvoiceStatus; label: string; description: string }[] = [
  { value: 'DRAFT', label: 'Draft', description: 'Still being prepared' },
  { value: 'GENERATED', label: 'Generated', description: 'Issued to the customer' },
  { value: 'PENDING', label: 'Pending', description: 'Issued, payment outstanding' },
  { value: 'PAID', label: 'Paid', description: 'Payment received in full' },
  { value: 'CANCELLED', label: 'Cancelled', description: 'Voided, excluded from sales' },
];

/** Step 4: tax treatment and payment status, with live totals underneath. */
export function StepGst({ draft, totals, business, onPatch }: StepGstProps) {
  const { colors, spacing, typography, radius } = useTheme();

  const suggested = useMemo(
    () =>
      suggestGstType(
        business?.gstin,
        draft.customerSnapshot?.gstin,
        business?.state,
        draft.placeOfSupply,
      ),
    [business?.gstin, business?.state, draft.customerSnapshot?.gstin, draft.placeOfSupply],
  );

  const showSuggestion = suggested !== draft.gstType;

  const gstTypeOptions = (Object.keys(GST_TYPE_LABELS) as GstType[]).map((value) => ({
    value,
    label: GST_TYPE_LABELS[value],
  }));

  return (
    <KeyboardAwareScrollView
      contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}
      keyboardShouldPersistTaps="handled"
      bottomOffset={KEYBOARD_BOTTOM_OFFSET}
    >
      <Text style={[typography.heading, { color: colors.text }]}>GST & payment</Text>
      <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2, marginBottom: spacing.lg }]}>
        Totals recalculate as you change these.
      </Text>

      <SelectInput
        label="GST Type"
        value={draft.gstType}
        options={gstTypeOptions}
        onChange={(value) => onPatch({ gstType: value })}
      />

      {showSuggestion ? (
        <Pressable
          onPress={() => onPatch({ gstType: suggested })}
          accessibilityRole="button"
          accessibilityLabel={`Use suggested GST type: ${GST_TYPE_LABELS[suggested]}`}
          style={({ pressed }) => [
            styles.suggestion,
            {
              backgroundColor: colors.infoSoft,
              borderRadius: radius.md,
              padding: spacing.md,
              marginTop: -spacing.sm,
              marginBottom: spacing.lg,
            },
            pressed && { opacity: 0.85 },
          ]}
        >
          <MaterialCommunityIcons name="lightbulb-outline" size={18} color={colors.info} />
          <Text style={[typography.caption, { color: colors.info, flex: 1 }]}>
            Based on the GSTIN state codes this looks like {GST_TYPE_LABELS[suggested]}. Tap to use it.
          </Text>
        </Pressable>
      ) : null}

      <GstRateInput value={draft.gstRate} onChange={(gstRate) => onPatch({ gstRate })} />

      <Card style={{ marginBottom: spacing.lg }}>
        <Text style={[typography.micro, { color: colors.textMuted, textTransform: 'uppercase' }]}>
          How the tax is split
        </Text>
        <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.xs }]}>
          {draft.gstType === 'CGST_SGST'
            ? `${draft.gstRate}% is charged as CGST ${draft.gstRate / 2}% plus SGST ${draft.gstRate / 2}%.`
            : draft.gstType === 'IGST'
              ? `${draft.gstRate}% is charged wholly as IGST.`
              : 'No GST will be charged on this invoice.'}
        </Text>
      </Card>

      <SelectInput
        label="Status"
        value={draft.status}
        options={STATUS_OPTIONS}
        onChange={(value) => onPatch({ status: value })}
      />

      <InvoiceSummary totals={totals} title="Live totals" />
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  suggestion: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
