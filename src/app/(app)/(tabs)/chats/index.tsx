import { createGroupChannelListFragment } from '@sendbird/uikit-react-native';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SearchInput } from '@/components/common/SearchInput';
import { Banner, Button, Text } from '@/components/ui';
import { ChatGate } from '@/features/messaging/components/ChatGate';
import { selectChatStatus } from '@/features/messaging/messagingSlice';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useAppSelector } from '@/store/hooks';
import { useTheme } from '@/theme';
import { openChannel } from '@/utils/navigation';

// Our own header (title, search, new chat) replaces UIKit's, whose "create" flow bypasses the backend.
const GroupChannelListFragment = createGroupChannelListFragment({ Header: () => null });

export default function ChatsScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const status = useAppSelector(selectChatStatus);
  const [query, setQuery] = useState('');
  const search = useDebouncedValue(query.trim(), 350);

  return (
    <View style={[styles.root, { paddingTop: insets.top, backgroundColor: t.colors.background }]}>
      <View style={styles.header}>
        <Text variant="title" accessibilityRole="header">
          Chats
        </Text>
        <Button title="New" variant="secondary" compact onPress={() => router.push('/discover')} accessibilityLabel="Start a new chat" />
      </View>
      <SearchInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search by member name"
        accessibilityLabel="Search conversations by member name"
      />
      {status === 'reconnecting' ? (
        <View style={styles.banner}>
          <Banner message="Reconnecting…" tone="info" />
        </View>
      ) : null}
      <ChatGate>
        <GroupChannelListFragment
          // Remount when the search changes so the collection is rebuilt with the new filter.
          key={search}
          channelListQueryParams={{
            includeEmpty: true, // new chats appear before their first message
            limit: 20,
            ...(search ? { nicknameContainsFilter: search } : {}),
          }}
          onPressChannel={(channel) => openChannel(channel.url)}
          onPressCreateChannel={() => router.push('/discover')}
        />
      </ChatGate>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  banner: { paddingHorizontal: 16, paddingBottom: 8 },
});
