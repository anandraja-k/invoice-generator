/**
 * Wires the keyboard's "next" key through a sequence of text inputs.
 *
 * Long forms (the business profile has fourteen fields) are tedious when every field
 * needs a tap. This returns the props that make Return advance to the next input and
 * submit on the last one.
 *
 * Fields are identified by name, so a form can declare its order once and stay correct
 * when fields are added or reordered.
 */

import { useCallback, useRef } from 'react';
import type { TextInput } from 'react-native';

export interface FieldChainProps {
  ref: (instance: TextInput | null) => void;
  returnKeyType: 'next' | 'done';
  blurOnSubmit: boolean;
  onSubmitEditing: () => void;
}

export function useFieldChain<TName extends string>(order: readonly TName[], onDone?: () => void) {
  const refs = useRef(new Map<TName, TextInput | null>());

  const focus = useCallback((name: TName) => {
    refs.current.get(name)?.focus();
  }, []);

  /** Spread onto a text input to make Return move to the next field. */
  const fieldProps = useCallback(
    (name: TName): FieldChainProps => {
      const index = order.indexOf(name);
      const next = index >= 0 ? order[index + 1] : undefined;

      return {
        ref: (instance: TextInput | null) => {
          refs.current.set(name, instance);
        },
        returnKeyType: next ? 'next' : 'done',
        // Keep the keyboard up while moving between fields; only let it close at the end.
        blurOnSubmit: !next,
        onSubmitEditing: () => {
          if (next) focus(next);
          else onDone?.();
        },
      };
    },
    [focus, onDone, order],
  );

  return { fieldProps, focus };
}
