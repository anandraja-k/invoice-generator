import React, { useCallback, useState } from 'react';
import { SelectInput } from '@/components/common/SelectInput';
import { CurrencyInput } from '@/components/common/CurrencyInput';
import { GST_RATE_OPTIONS } from '@/constants/gst';
import { parseNumericInput } from '@/models/schemas';

const CUSTOM = 'custom';

interface GstRateInputProps {
  label?: string;
  value: number;
  onChange: (rate: number) => void;
  hint?: string;
  error?: string;
}

function isPresetRate(rate: number): boolean {
  return (GST_RATE_OPTIONS as readonly number[]).includes(rate);
}

/**
 * GST percentage picker: the standard slabs plus a custom rate.
 *
 * Two things here are deliberate, because both were bugs before:
 *
 * 1. The mode is explicit state, never inferred from the value. Inferring it meant
 *    clearing the custom field set the rate to 0 -- itself a standard slab -- so the
 *    input unmounted and the keyboard dropped while the user was still typing.
 * 2. The custom field clamps to 0..100 *as you type*, so what the field shows is
 *    always what the invoice uses. Previously it displayed 999 and stored 100.
 */
export function GstRateInput({ label = 'GST Rate', value, onChange, hint, error }: GstRateInputProps) {
  const [mode, setMode] = useState<'preset' | 'custom'>(isPresetRate(value) ? 'preset' : 'custom');
  const [customText, setCustomText] = useState(isPresetRate(value) ? '' : String(value));

  const options = [
    ...GST_RATE_OPTIONS.map((rate) => ({ value: String(rate), label: `${rate}%` })),
    { value: CUSTOM, label: 'Custom rate', description: 'Any rate from 0 to 100' },
  ];

  const handleSelect = useCallback(
    (next: string) => {
      if (next === CUSTOM) {
        setMode('custom');
        setCustomText(String(value));
        return;
      }
      setMode('preset');
      setCustomText('');
      onChange(Number(next));
    },
    [onChange, value],
  );

  const handleCustom = useCallback(
    (next: string) => {
      // `next` is already clamped to 0..100 by CurrencyInput.
      setCustomText(next);
      onChange(parseNumericInput(next, 0));
    },
    [onChange],
  );

  return (
    <>
      <SelectInput
        label={label}
        value={mode === 'custom' ? CUSTOM : String(value)}
        options={options}
        onChange={handleSelect}
        hint={mode === 'preset' ? hint : undefined}
        error={error}
      />

      {mode === 'custom' ? (
        <CurrencyInput
          label="Custom GST Rate"
          plain
          value={customText}
          onChangeValue={handleCustom}
          maxValue={100}
          maxDecimals={2}
          suffix="%"
          hint="Between 0 and 100"
          autoFocus
        />
      ) : null}
    </>
  );
}
