import React, { useCallback } from 'react';
import { InputField, type InputFieldProps } from '@/components/common/InputField';
import { sanitiseNumericInput } from '@/utils/numericInput';

interface CurrencyInputProps extends Omit<InputFieldProps, 'value' | 'onChangeText' | 'prefix'> {
  value: string;
  onChangeValue: (value: string) => void;
  /** Hide the rupee symbol, e.g. for a percentage or a plain quantity. */
  plain?: boolean;
  allowDecimals?: boolean;
  /** Digits allowed after the decimal point. */
  maxDecimals?: number;
  /** Upper bound enforced as the user types, e.g. 100 for a percentage. */
  maxValue?: number;
}

/**
 * A numeric field that keeps its value as a string while the user types.
 *
 * Parsing to a number on every keystroke would fight the user: "1." and "1.0" are
 * both valid mid-typing states that `Number()` would collapse. The string is parsed
 * only when the form is read.
 */
export function CurrencyInput({
  value,
  onChangeValue,
  plain,
  allowDecimals = true,
  maxDecimals,
  maxValue,
  ...rest
}: CurrencyInputProps) {
  const handleChange = useCallback(
    (text: string) => {
      // The sanitised value is what the field shows and what the caller stores, so the
      // two can never disagree.
      onChangeValue(sanitiseNumericInput(text, { allowDecimals, maxDecimals, maxValue }));
    },
    [allowDecimals, maxDecimals, maxValue, onChangeValue],
  );

  return (
    <InputField
      {...rest}
      value={value}
      onChangeText={handleChange}
      keyboardType={allowDecimals ? 'decimal-pad' : 'number-pad'}
      prefix={plain ? undefined : '₹'}
      placeholder={rest.placeholder ?? '0'}
    />
  );
}
