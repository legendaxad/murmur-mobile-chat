import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { useTheme } from '@/theme';

export function SearchInput(props: TextInputProps & { accessibilityLabel: string }) {
  const t = useTheme();
  return (
    <View style={styles.wrap}>
      <TextInput
        {...props}
        autoCapitalize="none"
        autoCorrect={false}
        clearButtonMode="while-editing"
        returnKeyType="search"
        placeholderTextColor={t.colors.textMuted}
        style={[styles.input, t.typography.body, { backgroundColor: t.colors.surfaceAlt, color: t.colors.text }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingVertical: 8 },
  input: { minHeight: 42, borderRadius: 12, paddingHorizontal: 14 },
});
