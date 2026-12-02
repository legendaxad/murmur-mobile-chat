import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';

import { selectTotalUnread } from '@/features/messaging/messagingSlice';
import { NOTIFICATIONS_POLL_MS, useUnreadNotificationCountQuery } from '@/features/notifications/notificationsApi';
import { useAppSelector } from '@/store/hooks';
import { useTheme } from '@/theme';

type SymbolName = SymbolViewProps['name'];

const icon = (name: SymbolName) =>
  function TabIcon({ color }: { color: ColorValue }) {
    return <SymbolView name={name} tintColor={color} size={24} />;
  };

const badge = (n: number | undefined) => (n && n > 0 ? (n > 99 ? '99+' : n) : undefined);

export default function TabsLayout() {
  const t = useTheme();
  const chatUnread = useAppSelector(selectTotalUnread);
  const { data: notificationUnread } = useUnreadNotificationCountQuery(undefined, {
    pollingInterval: NOTIFICATIONS_POLL_MS,
    skipPollingIfUnfocused: true,
  });

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: t.colors.primary,
        tabBarInactiveTintColor: t.colors.textMuted,
        tabBarStyle: { backgroundColor: t.colors.surface, borderTopColor: t.colors.border },
        headerStyle: { backgroundColor: t.colors.surface },
        headerTintColor: t.colors.text,
        tabBarBadgeStyle: { backgroundColor: t.colors.badge },
      }}
    >
      <Tabs.Screen
        name="chats/index"
        options={{
          title: 'Chats',
          headerShown: false,
          tabBarBadge: badge(chatUnread),
          tabBarIcon: icon({ ios: 'bubble.left.and.bubble.right', android: 'chat', web: 'chat' }),
        }}
      />
      <Tabs.Screen
        name="discover/index"
        options={{
          title: 'Discover',
          tabBarIcon: icon({ ios: 'person.2', android: 'group', web: 'group' }),
        }}
      />
      <Tabs.Screen
        name="notifications/index"
        options={{
          title: 'Notifications',
          tabBarBadge: badge(notificationUnread),
          tabBarIcon: icon({ ios: 'bell', android: 'notifications', web: 'notifications' }),
        }}
      />
      <Tabs.Screen
        name="profile/index"
        options={{
          title: 'Profile',
          tabBarIcon: icon({ ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' }),
        }}
      />
    </Tabs>
  );
}
