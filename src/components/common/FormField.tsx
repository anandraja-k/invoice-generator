import React from 'react';
import type { TextInput } from 'react-native';
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { InputField, type InputFieldProps } from '@/components/common/InputField';

interface FormFieldProps<T extends FieldValues>
  extends Omit<InputFieldProps, 'value' | 'onChangeText' | 'error'> {
  control: Control<T>;
  name: FieldPath<T>;
  /** Supplied by `useFieldChain` so Return can advance to the next field. */
  inputRef?: (instance: TextInput | null) => void;
}

/**
 * Binds an InputField to React Hook Form.
 *
 * Values are kept as strings here and coerced by the zod schema on submit, so a
 * half-typed number like "12." never gets mangled mid-keystroke.
 */
export function FormField<T extends FieldValues>({
  control,
  name,
  inputRef,
  ...rest
}: FormFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
        <InputField
          {...rest}
          ref={inputRef}
          value={value === undefined || value === null ? '' : String(value)}
          onChangeText={onChange}
          onBlur={onBlur}
          error={error?.message}
        />
      )}
    />
  );
}
