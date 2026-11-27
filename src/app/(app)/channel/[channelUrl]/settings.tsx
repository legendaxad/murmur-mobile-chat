import { createGroupChannelSettingsFragment } from '@sendbird/uikit-react-native';
import { router } from 'expo-router';
import { Alert } from 'react-native';

import { ChannelLoader } from '@/features/messaging/components/ChannelLoader';
import { goBackOr } from '@/utils/navigation';

const GroupChannelSettingsFragment = createGroupChannelSettingsFragment();

export default function ChannelSettingsScreen() {
  return (
    <ChannelLoader>
      {(channel) => (
        <GroupChannelSettingsFragment
          channel={channel}
          onPressHeaderLeft={() => goBackOr('/chats')}
          onPressMenuMembers={() =>
            router.push({ pathname: '/channel/[channelUrl]/members', params: { channelUrl: channel.url } })
          }
          onPressMenuModeration={() =>
            Alert.alert('Not available yet', 'Moderation tools are not available in the mobile app yet.')
          }
          // Leaving goes through the SDK; it doesn't bypass any backend rule (the backend has no leave endpoint).
          onPressMenuLeaveChannel={() => router.dismissTo('/chats')}
        />
      )}
    </ChannelLoader>
  );
}
