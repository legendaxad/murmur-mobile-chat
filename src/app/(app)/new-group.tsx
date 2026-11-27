import { Stack } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Button, TextField } from '@/components/ui';
import { ContactPicker } from '@/features/contacts/components/ContactPicker';
import { useCreateGroupMutation } from '@/features/conversations/conversationsApi';
import { errorMessage } from '@/utils/apiError';
import { openChannel } from '@/utils/navigation';

export default function NewGroupScreen() {
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [createGroup, { isLoading }] = useCreateGroupMutation();

  const canCreate = name.trim().length > 0 && selected.size > 0;

  const submit = async () => {
    if (!canCreate || isLoading) return;
    try {
      const { channelUrl } = await createGroup({ name: name.trim(), memberIds: [...selected] }).unwrap();
      openChannel(channelUrl, { replace: true });
    } catch (err) {
      Alert.alert("Couldn't create the group", errorMessage(err));
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => <Button title="Create" compact disabled={!canCreate} loading={isLoading} onPress={submit} />,
        }}
      />
      <ContactPicker
        selected={selected}
        onToggle={(u) =>
          setSelected((s) => {
            const next = new Set(s);
            if (next.has(u.id)) next.delete(u.id);
            else if (next.size < 99) next.add(u.id);
            return next;
          })
        }
        header={
          <View style={styles.header}>
            <TextField label="Group name" value={name} onChangeText={setName} maxLength={80} placeholder="Weekend plans" />
          </View>
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  header: { padding: 16 },
});
