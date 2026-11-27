import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { Provider } from 'react-redux';

import { getConfigError } from '@/config/env';
import { AuthBootstrap } from '@/features/auth/components/AuthBootstrap';
import { ConfigErrorScreen } from '@/features/auth/components/ConfigErrorScreen';
import { selectIsSignedIn } from '@/features/auth/authSlice';
import { configureForegroundNotifications } from '@/features/notifications/pushNotifications';
import { useAppSelector } from '@/store/hooks';
import { getStore } from '@/store/store';
import { darkColors, lightColors } from '@/theme';

export { ErrorBoundary } from 'expo-router';

// Keep the native splash up until the session is restored, so the login screen never flashes.
void SplashScreen.preventAutoHideAsync().catch(() => undefined);
configureForegroundNotifications();

export default function RootLayout() {
  const scheme = useColorScheme();
  const configError = getConfigError();

  useEffect(() => {
    if (configError) void SplashScreen.hideAsync().catch(() => undefined);
  }, [configError]);

  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const palette = scheme === 'dark' ? darkColors : lightColors;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: palette.primary,
      background: palette.background,
      card: palette.surface,
      text: palette.text,
      border: palette.border,
    },
  };

  if (configError) return <ConfigErrorScreen message={configError.message} />;

  return (
    <Provider store={getStore()}>
      <ThemeProvider value={navTheme}>
        <StatusBar style="auto" />
        <AuthBootstrap>
          <RootNavigator />
        </AuthBootstrap>
      </ThemeProvider>
    </Provider>
  );
}

function RootNavigator() {
  const signedIn = useAppSelector(selectIsSignedIn);
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}
