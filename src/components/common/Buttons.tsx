import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface ButtonProps {
  label: string;
  onPress: () => void;
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
}

interface PrimaryButtonProps extends ButtonProps {
  /**
   * `inverse` flips the fill and the label for use on a coloured surface, such as
   * the navy dashboard header, where the standard filled button would disappear.
   */
  variant?: 'default' | 'inverse';
}

function useButtonLayout(compact?: boolean, fullWidth?: boolean) {
  const { radius, spacing, minTouchTarget } = useTheme();
  return {
    minHeight: compact ? 38 : minTouchTarget,
    borderRadius: radius.md,
    paddingHorizontal: compact ? spacing.md : spacing.lg,
    alignSelf: fullWidth ? ('stretch' as const) : ('auto' as const),
  };
}

/** Filled button for the single most important action on a screen. */
export function PrimaryButton({
  label,
  onPress,
  icon,
  disabled,
  loading,
  fullWidth,
  compact,
  style,
  accessibilityHint,
  variant = 'default',
}: PrimaryButtonProps) {
  const { colors, typography } = useTheme();
  const layout = useButtonLayout(compact, fullWidth);
  const inactive = disabled || loading;

  const inverse = variant === 'inverse';
  const fill = inverse ? colors.surface : colors.primary;
  const label_ = inverse ? colors.primary : colors.onPrimary;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: Boolean(inactive), busy: Boolean(loading) }}
      style={({ pressed }) => [
        styles.button,
        layout,
        { backgroundColor: inactive ? colors.borderStrong : fill },
        pressed && !inactive && { opacity: 0.88 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={label_} />
      ) : (
        <View style={styles.content}>
          {icon ? <MaterialCommunityIcons name={icon} size={18} color={label_} /> : null}
          <Text style={[typography.bodyStrong, { color: label_ }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

/** Outlined button for the alternative action next to a primary one. */
export function SecondaryButton({
  label,
  onPress,
  icon,
  disabled,
  loading,
  fullWidth,
  compact,
  style,
  accessibilityHint,
}: ButtonProps) {
  const { colors, typography } = useTheme();
  const layout = useButtonLayout(compact, fullWidth);
  const inactive = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: Boolean(inactive), busy: Boolean(loading) }}
      style={({ pressed }) => [
        styles.button,
        layout,
        {
          backgroundColor: colors.surface,
          borderWidth: 1.5,
          borderColor: inactive ? colors.border : colors.primary,
        },
        pressed && !inactive && { backgroundColor: colors.primarySoft },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.primary} />
      ) : (
        <View style={styles.content}>
          {icon ? (
            <MaterialCommunityIcons
              name={icon}
              size={18}
              color={inactive ? colors.textSubtle : colors.primary}
            />
          ) : null}
          <Text
            style={[typography.bodyStrong, { color: inactive ? colors.textSubtle : colors.primary }]}
          >
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

/** Low-emphasis text button, used for destructive or tertiary actions. */
export function TextButton({
  label,
  onPress,
  icon,
  tone = 'default',
  disabled,
}: Omit<ButtonProps, 'loading' | 'fullWidth' | 'compact' | 'style'> & {
  tone?: 'default' | 'danger';
}) {
  const { colors, typography, spacing, minTouchTarget } = useTheme();
  const color = tone === 'danger' ? colors.danger : colors.primary;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => [
        {
          minHeight: minTouchTarget,
          paddingHorizontal: spacing.sm,
          justifyContent: 'center',
        },
        pressed && { opacity: 0.6 },
      ]}
    >
      <View style={styles.content}>
        {icon ? (
          <MaterialCommunityIcons name={icon} size={17} color={disabled ? colors.textSubtle : color} />
        ) : null}
        <Text style={[typography.label, { color: disabled ? colors.textSubtle : color }]}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

/** Circular icon-only button, for compact row actions. */
export function IconButton({
  icon,
  onPress,
  label,
  tone = 'default',
  disabled,
}: {
  icon: IconName;
  onPress: () => void;
  label: string;
  tone?: 'default' | 'danger';
  disabled?: boolean;
}) {
  const { colors, radius } = useTheme();
  const color = tone === 'danger' ? colors.danger : colors.primary;
  const background = tone === 'danger' ? colors.dangerSoft : colors.primarySoft;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      hitSlop={8}
      style={({ pressed }) => [
        {
          width: 38,
          height: 38,
          borderRadius: radius.md,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: background,
        },
        pressed && { opacity: 0.7 },
      ]}
    >
      <MaterialCommunityIcons name={icon} size={19} color={disabled ? colors.textSubtle : color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
});
