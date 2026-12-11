import React from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  accessibilityLabel?: string;
}

/** The surface every list row and panel in the app sits on. */
export function Card({
  children,
  onPress,
  onLongPress,
  style,
  padded = true,
  accessibilityLabel,
}: CardProps) {
  const { colors, radius, spacing, isDark } = useTheme();

  const base: StyleProp<ViewStyle> = [
    styles.card,
    {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderColor: colors.border,
      padding: padded ? spacing.lg : 0,
      // Shadows read as mud on a dark canvas; a hairline border carries the edge instead.
      shadowColor: colors.shadow,
      shadowOpacity: isDark ? 0 : 0.06,
      elevation: isDark ? 0 : 2,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
    },
    style,
  ];

  if (!onPress && !onLongPress) return <View style={base}>{children}</View>;

  return (
    <Pressable
      style={({ pressed }) => [base, pressed && { opacity: 0.85 }]}
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
  },
});
