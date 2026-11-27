import { StyleSheet, Text, View } from 'react-native';

/** Shown when EXPO_PUBLIC_* configuration is missing or invalid. Deliberately has no dependencies. */
export function ConfigErrorScreen({ message }: { message: string }) {
  return (
    <View style={styles.root} accessibilityRole="alert">
      <Text style={styles.title}>App configuration error</Text>
      <Text style={styles.body}>{message}</Text>
      {__DEV__ ? <Text style={styles.hint}>Fix .env (see .env.example) and restart Metro with --clear.</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'center', padding: 24, gap: 12, backgroundColor: '#FFFFFF' },
  title: { fontSize: 20, fontWeight: '600', color: '#16161D' },
  body: { fontSize: 16, color: '#16161D' },
  hint: { fontSize: 13, color: '#6E6E7A' },
});
