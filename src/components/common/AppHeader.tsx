import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';

export interface HeaderAction {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  onPress: () => void;
}

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  actions?: HeaderAction[];
  /** Large centred title for tab roots; compact for pushed screens. */
  variant?: 'large' | 'compact';
}

/**
 * The screen header.
 *
 * Top inset is applied here rather than with SafeAreaView because Android draws
 * edge-to-edge under the status bar and the bottom inset belongs to the tab bar.
 */
export function AppHeader({ title, subtitle, onBack, actions, variant = 'compact' }: AppHeaderProps) {
  const { colors, spacing, typography, minTouchTarget } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + spacing.sm,
          paddingBottom: spacing.md,
          paddingHorizontal: spacing.lg,
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={styles.row}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={({ pressed }) => [
              {
                width: minTouchTarget,
                height: minTouchTarget,
                marginLeft: -spacing.sm,
                alignItems: 'flex-start',
                justifyContent: 'center',
              },
              pressed && { opacity: 0.6 },
            ]}
          >
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
          </Pressable>
        ) : null}

        <View style={styles.titles}>
          <Text
            numberOfLines={1}
            accessibilityRole="header"
            style={[variant === 'large' ? typography.title : typography.heading, { color: colors.text }]}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text numberOfLines={1} style={[typography.caption, { color: colors.textMuted }]}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        <View style={[styles.actions, { gap: spacing.xs }]}>
          {actions?.map((action) => (
            <Pressable
              key={action.label}
              onPress={action.onPress}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={action.label}
              style={({ pressed }) => [
                {
                  width: minTouchTarget,
                  height: minTouchTarget,
                  alignItems: 'center',
                  justifyContent: 'center',
                },
                pressed && { opacity: 0.6 },
              ]}
            >
              <MaterialCommunityIcons name={action.icon} size={22} color={colors.primary} />
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { borderBottomWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', alignItems: 'center' },
  titles: { flex: 1, justifyContent: 'center' },
  actions: { flexDirection: 'row', alignItems: 'center' },
});
