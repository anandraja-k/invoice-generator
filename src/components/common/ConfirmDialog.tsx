import React from 'react';
import { Button, Dialog, Portal, Text } from 'react-native-paper';
import { useTheme } from '@/theme/ThemeProvider';

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onDismiss: () => void;
}

/**
 * Confirmation prompt for destructive actions.
 *
 * Note the two Buttons are direct children of Dialog.Actions. Wrapping them in a
 * fragment trips a React 19 warning inside Paper, and this dialog deliberately holds
 * no text input: Paper dialogs do not lift for the keyboard under Android's
 * edge-to-edge mode, so anything needing input gets a real screen instead.
 */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive,
  onConfirm,
  onDismiss,
}: ConfirmDialogProps) {
  const { colors } = useTheme();

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onDismiss}>
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Content>
          <Text variant="bodyMedium">{message}</Text>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss} accessibilityLabel={cancelLabel}>
            {cancelLabel}
          </Button>
          <Button
            onPress={onConfirm}
            accessibilityLabel={confirmLabel}
            textColor={destructive ? colors.danger : colors.primary}
          >
            {confirmLabel}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
