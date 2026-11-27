import { createGroupChannelMembersFragment } from '@sendbird/uikit-react-native';
import { router } from 'expo-router';
import { Alert } from 'react-native';

import { ChannelLoader } from '@/features/messaging/components/ChannelLoader';
import { ChannelCustomType } from '@/lib/sendbird/sendbirdTypes';
import { goBackOr } from '@/utils/navigation';

const GroupChannelMembersFragment = createGroupChannelMembersFragment();

export default function ChannelMembersScreen() {
  return (
    <ChannelLoader>
      {(channel) => (
        <GroupChannelMembersFragment
          channel={channel}
          onPressHeaderLeft={() => goBackOr('/chats')}
          // UIKit's invite screen would add users through the SDK; ours goes through the backend.
          onPressHeaderRight={() => {
            if (channel.customType !== ChannelCustomType.GROUP) {
              Alert.alert('Direct chat', 'People can only be added to group chats. Start a new group instead.');
              return;
            }
            router.push({ pathname: '/channel/[channelUrl]/add-members', params: { channelUrl: channel.url } });
          }}
        />
      )}
    </ChannelLoader>
  );
}
