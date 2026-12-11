import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import type { InvoiceStatus } from '@/types/models';
import { INVOICE_STATUS_LABELS } from '@/constants/defaults';

/** Colour-codes an invoice's status so the list can be scanned at a glance. */
export function StatusBadge({ status, small }: { status: InvoiceStatus; small?: boolean }) {
  const { colors, radius, typography } = useTheme();

  const tone: Record<InvoiceStatus, { fg: string; bg: string }> = {
    DRAFT: { fg: colors.neutral, bg: colors.neutralSoft },
    GENERATED: { fg: colors.info, bg: colors.infoSoft },
    PAID: { fg: colors.success, bg: colors.successSoft },
    PENDING: { fg: colors.warning, bg: colors.warningSoft },
    CANCELLED: { fg: colors.danger, bg: colors.dangerSoft },
  };

  const { fg, bg } = tone[status];

  return (
    <View
      accessibilityLabel={`Status: ${INVOICE_STATUS_LABELS[status]}`}
      style={[
        styles.badge,
        {
          backgroundColor: bg,
          borderRadius: radius.pill,
          paddingHorizontal: small ? 8 : 10,
          paddingVertical: small ? 3 : 4,
        },
      ]}
    >
      <Text style={[small ? typography.micro : typography.label, { color: fg }]}>
        {INVOICE_STATUS_LABELS[status]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
  },
});
