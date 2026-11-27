import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { errorMessage } from '@/utils/apiError';
import { openChannel } from '@/utils/navigation';

import { useCreateDirectMutation } from './conversationsApi';

/**
 * Opens (or creates) the 1:1 chat with a user via the backend, which enforces blocks and DM policy.
 * Returns the id being started so only that row shows a spinner.
 */
export function useStartDirectChat() {
  const [createDirect] = useCreateDirectMutation();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const start = useCallback(
    async (userId: string) => {
      if (pendingId) return;
      setPendingId(userId);
      try {
        const { channelUrl } = await createDirect(userId).unwrap();
        openChannel(channelUrl);
      } catch (err) {
        Alert.alert("Couldn't start the chat", errorMessage(err));
      } finally {
        setPendingId(null);
      }
    },
    [createDirect, pendingId],
  );

  return { start, pendingId };
}
