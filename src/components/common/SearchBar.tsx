import React from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';

interface SearchBarProps {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  onFilterPress?: () => void;
  filterActive?: boolean;
}

export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search',
  onFilterPress,
  filterActive,
}: SearchBarProps) {
  const { colors, radius, spacing, typography, minTouchTarget } = useTheme();

  return (
    <View style={[styles.row, { gap: spacing.sm }]}>
      <View
        style={[
          styles.field,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: radius.md,
            minHeight: minTouchTarget,
            paddingHorizontal: spacing.md,
          },
        ]}
      >
        <MaterialCommunityIcons name="magnify" size={19} color={colors.textSubtle} />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textSubtle}
          accessibilityLabel={placeholder}
          returnKeyType="search"
          autoCorrect={false}
          style={[typography.body, { flex: 1, color: colors.text, paddingVertical: spacing.sm }]}
        />
        {value.length > 0 ? (
          <Pressable
            onPress={() => onChangeText('')}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
          >
            <MaterialCommunityIcons name="close-circle" size={17} color={colors.textSubtle} />
          </Pressable>
        ) : null}
      </View>

      {onFilterPress ? (
        <Pressable
          onPress={onFilterPress}
          accessibilityRole="button"
          accessibilityLabel="Filter"
          accessibilityState={{ selected: Boolean(filterActive) }}
          style={({ pressed }) => [
            {
              width: minTouchTarget,
              height: minTouchTarget,
              borderRadius: radius.md,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: filterActive ? colors.primary : colors.surface,
              borderWidth: 1,
              borderColor: filterActive ? colors.primary : colors.border,
            },
            pressed && { opacity: 0.8 },
          ]}
        >
          <MaterialCommunityIcons
            name="tune-variant"
            size={19}
            color={filterActive ? colors.onPrimary : colors.textMuted}
          />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  field: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1 },
});
