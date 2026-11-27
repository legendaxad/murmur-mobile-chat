import type { SendbirdGroupChannel } from '@sendbird/uikit-utils';
import { router, Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert } from 'react-native';

import { Button } from '@/components/ui';
import { ContactPicker } from '@/features/contacts/components/ContactPicker';
import { useAddMembersMutation } from '@/features/conversations/conversationsApi';
import { ChannelLoader } from '@/features/messaging/components/ChannelLoader';
import { errorMessage } from '@/utils/apiError';

export default function AddMembersScreen() {
  return <ChannelLoader>{(channel) => <AddMembers channel={channel} />}</ChannelLoader>;
}

function AddMembers({ channel }: { channel: SendbirdGroupChannel }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [addMembers, { isLoading }] = useAddMembersMutation();
  const memberIds = useMemo(() => new Set(channel.members.map((m) => m.userId)), [channel.members]);

  const submit = async () => {
    try {
      await addMembers({ channelUrl: channel.url, userIds: [...selected] }).unwrap();
      router.back();
    } catch (err) {
      Alert.alert("Couldn't add members", errorMessage(err));
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Button
              title={selected.size ? `Add (${selected.size})` : 'Add'}
              compact
              disabled={!selected.size}
              loading={isLoading}
              onPress={submit}
            />
          ),
        }}
      />
      <ContactPicker
        selected={selected}
        excludeIds={memberIds}
        onToggle={(u) =>
          setSelected((s) => {
            const next = new Set(s);
            if (next.has(u.id)) next.delete(u.id);
            else next.add(u.id);
            return next;
          })
        }
      />
    </>
  );
}
