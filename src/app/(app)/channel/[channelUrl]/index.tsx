import { createGroupChannelFragment } from '@sendbird/uikit-react-native';
import { router } from 'expo-router';

import { ChannelLoader } from '@/features/messaging/components/ChannelLoader';
import { mediaRegistry } from '@/lib/sendbird/mediaRegistry';
import { goBackOr } from '@/utils/navigation';

const GroupChannelFragment = createGroupChannelFragment();

/** Messages, history, files, voice, reactions, quote replies, receipts and typing: all Sendbird UIKit. */
export default function ChannelScreen() {
  return (
    <ChannelLoader>
      {(channel) => (
        <GroupChannelFragment
          channel={channel}
          onChannelDeleted={() => router.replace('/chats')}
          onPressHeaderLeft={() => goBackOr('/chats')}
          onPressHeaderRight={() =>
            router.push({ pathname: '/channel/[channelUrl]/settings', params: { channelUrl: channel.url } })
          }
          onPressMediaMessage={(message, deleteMessage) => {
            const messageId = mediaRegistry.put(message, deleteMessage);
            router.push({ pathname: '/media/[messageId]', params: { messageId } });
          }}
        />
      )}
    </ChannelLoader>
  );
}
