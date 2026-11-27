import { router, Stack } from 'expo-router';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { Avatar, Button, Divider, EmptyState, ErrorState, LoadingState, Text } from '@/components/ui';
import { useAcceptContactRequestMutation, useRemoveContactRequestMutation } from '@/features/contacts/contactsApi';
import {
  NOTIFICATIONS_POLL_MS,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsQuery,
} from '@/features/notifications/notificationsApi';
import { useTheme } from '@/theme';
import type { AppNotification } from '@/types/api';
import { errorMessage } from '@/utils/apiError';
import { formatRelative } from '@/utils/format';
import { openChannel } from '@/utils/navigation';

/** In-app notifications from the backend. Remote push is not configured (docs/push-notifications.md). */
export default function NotificationsScreen() {
  const t = useTheme();
  const { data, isLoading, isFetching, error, refetch } = useNotificationsQuery(undefined, {
    pollingInterval: NOTIFICATIONS_POLL_MS,
    skipPollingIfUnfocused: true,
  });
  const [markRead] = useMarkNotificationReadMutation();
  const [markAll, markAllState] = useMarkAllNotificationsReadMutation();
  const hasUnread = (data ?? []).some((n) => !n.readAt);

  if (isLoading) return <LoadingState label="Loading notifications" />;
  if (error && !data) return <ErrorState message={errorMessage(error)} onRetry={refetch} />;

  const open = (n: AppNotification) => {
    if (!n.readAt) void markRead(n.id);
    if (n.type === 'group_added' && n.data.channelUrl) openChannel(n.data.channelUrl);
    else if (n.actor) router.push({ pathname: '/user/[id]', params: { id: n.actor.id } });
  };

  return (
    <View style={[styles.root, { backgroundColor: t.colors.background }]}>
      <Stack.Screen
        options={{
          headerRight: () =>
            hasUnread ? (
              <Button
                title="Mark all read"
                compact
                variant="ghost"
                style={styles.headerButton}
                loading={markAllState.isLoading}
                onPress={() => void markAll()}
              />
            ) : null,
        }}
      />
      <FlatList
        data={data ?? []}
        keyExtractor={(n) => n.id}
        ItemSeparatorComponent={Divider}
        refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={() => void refetch()} />}
        contentContainerStyle={!data?.length ? styles.grow : undefined}
        ListEmptyComponent={
          <EmptyState title="You're all caught up" message="Contact requests and group invites will show up here." />
        }
        renderItem={({ item }) => <NotificationRow n={item} onPress={() => open(item)} />}
      />
    </View>
  );
}

function describe(n: AppNotification): string {
  const who = n.actor?.displayName ?? 'Someone';
  switch (n.type) {
    case 'contact_request':
      return `${who} sent you a contact request`;
    case 'contact_accepted':
      return `${who} accepted your contact request`;
    case 'group_added':
      return `${who} added you to ${n.data.channelName ? `“${n.data.channelName}”` : 'a group'}`;
  }
}

function NotificationRow({ n, onPress }: { n: AppNotification; onPress: () => void }) {
  const t = useTheme();
  const [accept, acceptState] = useAcceptContactRequestMutation();
  const [decline, declineState] = useRemoveContactRequestMutation();
  const [markRead] = useMarkNotificationReadMutation();
  const friendshipId = n.type === 'contact_request' ? n.data.friendshipId : undefined;

  const act = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      if (!n.readAt) void markRead(n.id);
    } catch (err) {
      // 404: the request was already handled or withdrawn.
      Alert.alert('Request unavailable', errorMessage(err));
    }
  };

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${n.readAt ? '' : 'Unread. '}${describe(n)}`}
      style={({ pressed }) => [
        styles.row,
        !n.readAt && { backgroundColor: t.colors.primarySoft },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Avatar uri={n.actor?.avatarUrl} name={n.actor?.displayName ?? '?'} size={40} />
      <View style={styles.body}>
        <Text>{describe(n)}</Text>
        <Text variant="caption" muted>
          {formatRelative(n.createdAt)}
        </Text>
        {friendshipId ? (
          <View style={styles.actions}>
            <Button title="Accept" compact loading={acceptState.isLoading} onPress={() => act(() => accept(friendshipId).unwrap())} />
            <Button
              title="Decline"
              compact
              variant="ghost"
              loading={declineState.isLoading}
              onPress={() => act(() => decline(friendshipId).unwrap())}
            />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  grow: { flexGrow: 1 },
  row: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  body: { flex: 1, gap: 4 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 6 },
  headerButton: { marginRight: 12 },
});
