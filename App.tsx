import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { PaperProvider } from 'react-native-paper';
import { NavigationContainer } from '@react-navigation/native';
import { AppThemeProvider, useThemeBundle } from '@/theme/ThemeProvider';
import { ToastProvider } from '@/components/common/Toast';
import { LoadingView } from '@/components/common/LoadingView';
import { RootNavigator } from '@/navigation/RootNavigator';
import { useAppBootstrap } from '@/hooks/useAppBootstrap';

/**
 * Holds the UI back until every store has been read from disk, so the app never
 * flashes an empty dashboard before its data arrives.
 */
function AppContent() {
  const { ready } = useAppBootstrap();

  if (!ready) return <LoadingView message="Loading your data" />;
  return <RootNavigator />;
}

export default function App() {
  const { app, paper, navigation } = useThemeBundle();

  return (
    // SafeAreaProvider must be the outermost provider: React Navigation reads its
    // insets, and without it the bottom tab bar sits under Android's gesture bar.
    <SafeAreaProvider>
      {/*
        KeyboardProvider tracks the Android IME inset. Android draws edge-to-edge from
        SDK 55 on, which stops the system honouring windowSoftInputMode="adjustResize",
        so without this every form input sits behind the keyboard.
      */}
      <KeyboardProvider>
        <AppThemeProvider theme={app}>
          <PaperProvider theme={paper}>
            <ToastProvider>
              <NavigationContainer theme={navigation}>
                <StatusBar style={app.isDark ? 'light' : 'dark'} />
                <AppContent />
              </NavigationContainer>
            </ToastProvider>
          </PaperProvider>
        </AppThemeProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}
