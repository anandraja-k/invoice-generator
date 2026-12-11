import React, { useCallback, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';
import { formatDisplayDate, parseISODate, toISODate } from '@/utils/date';

interface DateInputProps {
  label?: string;
  value?: string;
  onChange: (isoDate: string) => void;
  error?: string;
  hint?: string;
  required?: boolean;
  placeholder?: string;
  minimumDate?: Date;
  maximumDate?: Date;
}

/** A tappable field that opens the platform date picker. */
export function DateInput({
  label,
  value,
  onChange,
  error,
  hint,
  required,
  placeholder = 'Select date',
  minimumDate,
  maximumDate,
}: DateInputProps) {
  const { colors, radius, spacing, typography, minTouchTarget } = useTheme();
  const [open, setOpen] = useState(false);

  const handleChange = useCallback(
    (event: DateTimePickerEvent, selected?: Date) => {
      // On Android the picker is a modal dialog that must be closed either way.
      if (Platform.OS === 'android') setOpen(false);
      if (event.type === 'dismissed' || !selected) return;
      onChange(toISODate(selected));
    },
    [onChange],
  );

  const current = parseISODate(value) ?? new Date();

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
        accessibilityLabel={label ? `${label}. ${value ? formatDisplayDate(value) : placeholder}` : placeholder}
        accessibilityHint="Opens a date picker"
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
        <Text style={[typography.body, { color: value ? colors.text : colors.textSubtle }]}>
          {value ? formatDisplayDate(value) : placeholder}
        </Text>
        <MaterialCommunityIcons name="calendar-month-outline" size={19} color={colors.textMuted} />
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

      {open ? (
        <DateTimePicker
          value={current}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleChange}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
        />
      ) : null}

      {open && Platform.OS === 'ios' ? (
        <Pressable
          onPress={() => setOpen(false)}
          accessibilityRole="button"
          accessibilityLabel="Done choosing date"
          style={{ alignSelf: 'flex-end', padding: spacing.sm }}
        >
          <Text style={[typography.label, { color: colors.primary }]}>Done</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
