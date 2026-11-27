import { Alert } from 'react-native';

import { Button } from '@/components/ui';
import type { Relationship } from '@/types/api';
import { errorMessage } from '@/utils/apiError';

import {
  useAcceptContactRequestMutation,
  useContactRequestsQuery,
  useSendContactRequestMutation,
} from '../contactsApi';

/** The contact action that fits the backend-reported relationship. */
export function RelationshipAction({ userId, relationship }: { userId: string; relationship: Relationship }) {
  const [send, sendState] = useSendContactRequestMutation();
  const [accept, acceptState] = useAcceptContactRequestMutation();
  const { data: requests } = useContactRequestsQuery(undefined, { skip: relationship !== 'incoming' });

  const run = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
    } catch (err) {
      Alert.alert('Something went wrong', errorMessage(err));
    }
  };

  switch (relationship) {
    case 'none':
      return (
        <Button title="Add" compact variant="secondary" loading={sendState.isLoading} onPress={() => run(() => send(userId).unwrap())} />
      );
    case 'outgoing':
      return <Button title="Requested" compact variant="ghost" disabled />;
    case 'incoming': {
      const request = requests?.find((r) => r.direction === 'incoming' && r.user.id === userId);
      return (
        <Button
          title="Accept"
          compact
          loading={acceptState.isLoading}
          disabled={!request}
          onPress={() => request && run(() => accept(request.id).unwrap())}
        />
      );
    }
    case 'blocked':
      return <Button title="Blocked" compact variant="ghost" disabled />;
    case 'contacts':
    case 'self':
      return null;
  }
}
