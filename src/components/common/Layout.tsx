import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardStickyView, useKeyboardState } from 'react-native-keyboard-controller';
import { useTheme } from '@/theme/ThemeProvider';

/** Fills the screen with the app background. */
export function Screen({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return <View style={[styles.flex, { backgroundColor: colors.background }, style]}>{children}</View>;
}

/** A labelled group of form fields or rows. */
export function SectionTitle({ title, action }: { title: string; action?: React.ReactNode }) {
  const { colors, spacing, typography } = useTheme();
  return (
    <View
      style={[
        styles.sectionRow,
        { marginTop: spacing.xl, marginBottom: spacing.sm, paddingHorizontal: spacing.lg },
      ]}
    >
      <Text style={[typography.micro, { color: colors.textMuted, textTransform: 'uppercase' }]}>
        {title}
      </Text>
      {action}
    </View>
  );
}

/** A label/value row, used across detail screens. */
export function DetailRow({
  label,
  value,
  strong,
  tone,
}: {
  label: string;
  value: string;
  strong?: boolean;
  tone?: 'default' | 'muted' | 'danger' | 'success';
}) {
  const { colors, spacing, typography } = useTheme();
  const valueColor =
    tone === 'danger'
      ? colors.danger
      : tone === 'success'
        ? colors.success
        : tone === 'muted'
          ? colors.textMuted
          : colors.text;

  return (
    <View style={[styles.detailRow, { paddingVertical: spacing.xs }]}>
      <Text style={[typography.body, { color: colors.textMuted, flex: 1 }]}>{label}</Text>
      <Text
        style={[
          strong ? typography.bodyStrong : typography.body,
          { color: valueColor, textAlign: 'right', flexShrink: 0 },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

/** Thin divider used inside cards. */
export function Divider({ spacingY = 8 }: { spacingY?: number }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        height: StyleSheet.hairlineWidth,
        backgroundColor: colors.border,
        marginVertical: spacingY,
      }}
    />
  );
}

/**
 * The sticky action bar pinned to the bottom of the create/edit flows.
 *
 * It rides up with the keyboard, so Save and Next stay reachable while typing. The
 * gesture-bar inset is dropped while the keyboard is open: safe-area-context
 * deliberately excludes the IME, so keeping it would leave a band of dead space
 * floating above the keys.
 */
export function StickyActionBar({ children }: { children: React.ReactNode }) {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardState();

  const bottomPadding = keyboard.isVisible
    ? spacing.lg
    : Math.max(spacing.lg, insets.bottom + spacing.sm);

  return (
    <KeyboardStickyView offset={{ closed: 0, opened: 0 }}>
      <View
        style={{
          flexDirection: 'row',
          gap: spacing.sm,
          padding: spacing.lg,
          paddingBottom: bottomPadding,
          backgroundColor: colors.surface,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: colors.border,
        }}
      >
        {children}
      </View>
    </KeyboardStickyView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  detailRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
});
