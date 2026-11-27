import { useGroupChannel } from '@sendbird/uikit-chat-hooks';
import { useSendbirdChat } from '@sendbird/uikit-react-native';
import type { SendbirdGroupChannel } from '@sendbird/uikit-utils';
import { useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';

import { Button, EmptyState, LoadingState } from '@/components/ui';
import { goBackOr } from '@/utils/navigation';

import { ChatGate } from './ChatGate';

/** Reads `channelUrl` from the route, waits for the chat connection, and loads the channel. */
export function ChannelLoader({ children }: { children: (channel: SendbirdGroupChannel) => ReactNode }) {
  const { channelUrl } = useLocalSearchParams<{ channelUrl: string }>();
  return (
    <ChatGate>
      <Loader channelUrl={channelUrl ?? ''}>{children}</Loader>
    </ChatGate>
  );
}

function Loader({ channelUrl, children }: { channelUrl: string; children: (c: SendbirdGroupChannel) => ReactNode }) {
  const { sdk } = useSendbirdChat();
  const { channel, loading } = useGroupChannel(sdk, channelUrl);

  if (loading) return <LoadingState label="Loading conversation" />;
  if (!channel) {
    return (
      <EmptyState
        title="Conversation unavailable"
        message="It may have been deleted, or you're no longer a member."
        action={<Button title="Back to chats" variant="secondary" onPress={() => goBackOr('/chats')} />}
      />
    );
  }
  return <>{children(channel)}</>;
}
