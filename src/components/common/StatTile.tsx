import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';

interface StatTileProps {
  label: string;
  value: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'info';
  onPress?: () => void;
}

/** A single dashboard figure. */
export function StatTile({ label, value, icon, tone = 'primary', onPress }: StatTileProps) {
  const { colors, radius, spacing, typography, isDark } = useTheme();

  const tones = {
    primary: { fg: colors.primary, bg: colors.primarySoft },
    success: { fg: colors.success, bg: colors.successSoft },
    warning: { fg: colors.warning, bg: colors.warningSoft },
    danger: { fg: colors.danger, bg: colors.dangerSoft },
    info: { fg: colors.info, bg: colors.infoSoft },
  } as const;

  const { fg, bg } = tones[tone];

  const content = (
    <>
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: radius.sm,
          backgroundColor: bg,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: spacing.sm,
        }}
      >
        <MaterialCommunityIcons name={icon} size={18} color={fg} />
      </View>
      <Text numberOfLines={1} style={[typography.heading, { color: colors.text }]}>
        {value}
      </Text>
      <Text numberOfLines={2} style={[typography.caption, { color: colors.textMuted, marginTop: 1 }]}>
        {label}
      </Text>
    </>
  );

  const style = [
    styles.tile,
    {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      padding: spacing.md,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: colors.border,
      shadowColor: colors.shadow,
      shadowOpacity: isDark ? 0 : 0.05,
      elevation: isDark ? 0 : 1,
    },
  ];

  if (!onPress) {
    return (
      <View accessibilityLabel={`${label}: ${value}`} style={style}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      style={({ pressed }) => [style, pressed && { opacity: 0.85 }]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minWidth: 0,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 5,
  },
});
