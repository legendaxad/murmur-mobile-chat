import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar, Text } from '@/components/ui';
import { useTheme } from '@/theme';
import type { PublicUser } from '@/types/api';

export function UserRow({
  user,
  subtitle,
  right,
  onPress,
  selected,
}: {
  user: PublicUser;
  subtitle?: string;
  right?: ReactNode;
  onPress?: () => void;
  selected?: boolean;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={selected !== undefined ? { selected } : undefined}
      accessibilityLabel={`${user.displayName}, @${user.username}`}
      style={({ pressed }) => [styles.row, pressed && onPress ? { backgroundColor: t.colors.surfaceAlt } : null]}
    >
      <Avatar uri={user.avatarUrl} name={user.displayName} />
      <View style={styles.body}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {user.displayName}
        </Text>
        <Text variant="caption" muted numberOfLines={1}>
          {subtitle ?? `@${user.username}`}
        </Text>
      </View>
      {right}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10, minHeight: 64 },
  body: { flex: 1, minWidth: 0 },
});
