import * as SplashScreen from 'expo-splash-screen';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Text } from '@/components/ui';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { useTheme } from '@/theme';

import { signedOut } from '../authSlice';
import { restoreSession } from '../authThunks';

/**
 * Restores the session once on launch. While restoring, nothing renders and the native splash stays
 * visible; navigation mounts only once the auth status is known.
 */
export function AuthBootstrap({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const status = useAppSelector((s) => s.auth.status);
  const restoreError = useAppSelector((s) => s.auth.restoreError);

  useEffect(() => {
    void dispatch(restoreSession());
  }, [dispatch]);

  useEffect(() => {
    if (status !== 'restoring') void SplashScreen.hideAsync().catch(() => undefined);
  }, [status]);

  if (status === 'restoring') return null;
  if (status === 'restoreFailed') {
    return (
      <RestoreFailed
        message={restoreError ?? "Can't reach the server."}
        onRetry={() => void dispatch(restoreSession())}
        onSignOut={() => dispatch(signedOut())}
      />
    );
  }
  return <>{children}</>;
}

function RestoreFailed({ message, onRetry, onSignOut }: { message: string; onRetry: () => void; onSignOut: () => void }) {
  const t = useTheme();
  return (
    <SafeAreaView style={[styles.root, { backgroundColor: t.colors.background }]}>
      <View style={styles.body}>
        <Text variant="heading" style={styles.center}>
          {"You're offline"}
        </Text>
        <Text muted style={styles.center}>
          {message}
        </Text>
        <Button title="Try again" onPress={onRetry} />
        <Button title="Sign in with a different account" variant="ghost" onPress={onSignOut} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { flex: 1, justifyContent: 'center', padding: 24, gap: 12 },
  center: { textAlign: 'center' },
});
