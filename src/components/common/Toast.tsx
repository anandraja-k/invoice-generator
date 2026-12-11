import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Snackbar } from 'react-native-paper';
import { useTheme } from '@/theme/ThemeProvider';

type ToastTone = 'info' | 'success' | 'error';

interface ToastContextValue {
  show: (message: string, tone?: ToastTone) => void;
  showError: (error: unknown, fallback?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider');
  return context;
}

/**
 * App-wide transient messaging.
 *
 * Errors surface here rather than as alerts so that a failed share or print never
 * blocks the screen the user was working on.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const [message, setMessage] = useState<string | null>(null);
  const [tone, setTone] = useState<ToastTone>('info');

  const show = useCallback((text: string, nextTone: ToastTone = 'info') => {
    setMessage(text);
    setTone(nextTone);
  }, []);

  const showError = useCallback(
    (error: unknown, fallback = 'Something went wrong.') => {
      const text = error instanceof Error && error.message ? error.message : fallback;
      show(text, 'error');
    },
    [show],
  );

  const value = useMemo(() => ({ show, showError }), [show, showError]);

  const background =
    tone === 'error' ? colors.danger : tone === 'success' ? colors.success : colors.primaryDark;

  return (
    <ToastContext.Provider value={value}>
      {children}
      <Snackbar
        visible={message !== null}
        onDismiss={() => setMessage(null)}
        duration={tone === 'error' ? 5000 : 3000}
        style={{ backgroundColor: background }}
        action={{ label: 'Dismiss', textColor: '#fff', onPress: () => setMessage(null) }}
      >
        {message ?? ''}
      </Snackbar>
    </ToastContext.Provider>
  );
}
