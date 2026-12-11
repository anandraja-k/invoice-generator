import React, { forwardRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';

export interface InputFieldProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  /** Text shown inside the field's left edge, e.g. a currency symbol. */
  prefix?: string;
  /** Text shown inside the field's right edge, e.g. a unit or a percent sign. */
  suffix?: string;
  containerStyle?: StyleProp<ViewStyle>;
}

/** The single text input used by every form in the app. */
export const InputField = forwardRef<TextInput, InputFieldProps>(function InputField(
  { label, error, hint, required, prefix, suffix, containerStyle, ...inputProps },
  ref,
) {
  const { colors, radius, spacing, typography, minTouchTarget } = useTheme();
  const [focused, setFocused] = useState(false);

  const borderColor = error ? colors.danger : focused ? colors.accent : colors.border;

  return (
    <View style={[{ marginBottom: spacing.lg }, containerStyle]}>
      {label ? (
        <Text style={[typography.label, { color: colors.textMuted, marginBottom: spacing.xs }]}>
          {label}
          {required ? <Text style={{ color: colors.danger }}> *</Text> : null}
        </Text>
      ) : null}

      <View
        style={[
          styles.wrapper,
          {
            borderColor,
            borderRadius: radius.md,
            backgroundColor: colors.surface,
            minHeight: minTouchTarget,
            paddingHorizontal: spacing.md,
            borderWidth: focused || error ? 1.6 : 1,
          },
          inputProps.multiline && { minHeight: 90, alignItems: 'flex-start' },
        ]}
      >
        {prefix ? (
          <Text style={[typography.body, { color: colors.textMuted, marginRight: 4 }]}>{prefix}</Text>
        ) : null}

        <TextInput
          ref={ref}
          placeholderTextColor={colors.textSubtle}
          {...inputProps}
          onFocus={(event) => {
            setFocused(true);
            inputProps.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            inputProps.onBlur?.(event);
          }}
          accessibilityLabel={inputProps.accessibilityLabel ?? label}
          style={[
            typography.body,
            styles.input,
            { color: colors.text, paddingVertical: spacing.sm },
            inputProps.multiline && { textAlignVertical: 'top', paddingTop: spacing.sm },
          ]}
        />

        {suffix ? (
          <Text style={[typography.body, { color: colors.textMuted, marginLeft: 4 }]}>{suffix}</Text>
        ) : null}
      </View>

      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[typography.caption, { color: colors.danger, marginTop: spacing.xs }]}
        >
          {error}
        </Text>
      ) : hint ? (
        <Text style={[typography.caption, { color: colors.textSubtle, marginTop: spacing.xs }]}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
  },
});
