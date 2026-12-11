import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Modal, Portal } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';

export interface SelectOption<T extends string | number> {
  value: T;
  label: string;
  description?: string;
}

interface SelectInputProps<T extends string | number> {
  label?: string;
  value?: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  error?: string;
  hint?: string;
  required?: boolean;
}

/** A field that opens a sheet of options. Used wherever a native picker would feel out of place. */
export function SelectInput<T extends string | number>({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select',
  error,
  hint,
  required,
}: SelectInputProps<T>) {
  const { colors, radius, spacing, typography, minTouchTarget } = useTheme();
  const [open, setOpen] = useState(false);

  const selected = options.find((option) => option.value === value);

  return (
    <View style={{ marginBottom: spacing.lg }}>
      {label ? (
        <Text style={[typography.label, { color: colors.textMuted, marginBottom: spacing.xs }]}>
          {label}
          {required ? <Text style={{ color: colors.danger }}> *</Text> : null}
        </Text>
      ) : null}

      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label ?? 'Option'}. ${selected?.label ?? placeholder}`}
        accessibilityHint="Opens a list of choices"
        style={({ pressed }) => [
          styles.field,
          {
            borderColor: error ? colors.danger : colors.border,
            borderRadius: radius.md,
            backgroundColor: colors.surface,
            minHeight: minTouchTarget,
            paddingHorizontal: spacing.md,
            borderWidth: error ? 1.6 : 1,
          },
          pressed && { backgroundColor: colors.surfaceSunken },
        ]}
      >
        <Text
          numberOfLines={1}
          style={[typography.body, { color: selected ? colors.text : colors.textSubtle, flex: 1 }]}
        >
          {selected?.label ?? placeholder}
        </Text>
        <MaterialCommunityIcons name="chevron-down" size={20} color={colors.textMuted} />
      </Pressable>

      {error ? (
        <Text style={[typography.caption, { color: colors.danger, marginTop: spacing.xs }]}>
          {error}
        </Text>
      ) : hint ? (
        <Text style={[typography.caption, { color: colors.textSubtle, marginTop: spacing.xs }]}>
          {hint}
        </Text>
      ) : null}

      <Portal>
        <Modal
          visible={open}
          onDismiss={() => setOpen(false)}
          contentContainerStyle={[
            styles.sheet,
            { backgroundColor: colors.surface, borderRadius: radius.lg, margin: spacing.xl },
          ]}
        >
          {label ? (
            <Text
              style={[
                typography.heading,
                { color: colors.text, padding: spacing.lg, paddingBottom: spacing.sm },
              ]}
            >
              {label}
            </Text>
          ) : null}

          <ScrollView bounces={false}>
            {options.map((option) => {
              const active = option.value === value;
              return (
                <Pressable
                  key={String(option.value)}
                  onPress={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={option.label}
                  style={({ pressed }) => [
                    {
                      paddingHorizontal: spacing.lg,
                      paddingVertical: spacing.md,
                      minHeight: minTouchTarget,
                      backgroundColor: active ? colors.primarySoft : 'transparent',
                    },
                    pressed && { backgroundColor: colors.surfaceSunken },
                  ]}
                >
                  <View style={styles.optionRow}>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          typography.body,
                          { color: active ? colors.primary : colors.text, fontWeight: active ? '700' : '400' },
                        ]}
                      >
                        {option.label}
                      </Text>
                      {option.description ? (
                        <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]}>
                          {option.description}
                        </Text>
                      ) : null}
                    </View>
                    {active ? (
                      <MaterialCommunityIcons name="check" size={20} color={colors.primary} />
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheet: {
    maxHeight: '70%',
    overflow: 'hidden',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
