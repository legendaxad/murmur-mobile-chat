import { useConnection, useSendbirdChat } from '@sendbird/uikit-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';

import { getConfig } from '@/config/env';
import { createConnectionController } from '@/lib/sendbird/sendbirdConnection';
import { addChatEventHandlers, fetchTotalUnread, removeChatEventHandlers } from '@/lib/sendbird/sendbirdEvents';
import type { FetchSendbirdSession } from '@/lib/sendbird/sendbirdTypes';
import { useAppDispatch } from '@/store/hooks';
import type { Me } from '@/types/api';

import { connectionChanged, totalUnreadChanged } from '../messagingSlice';

/**
 * Connects the signed-in user to Sendbird (user id = backend user id) with a backend-issued session
 * token, mirrors connection state and the unread total into Redux, and disconnects on unmount.
 * The SDK reconnects by itself after network changes and app foregrounding.
 */
export function useChatConnection(user: Me, fetchSession: FetchSendbirdSession) {
  const dispatch = useAppDispatch();
  const { sdk } = useSendbirdChat();
  const { connect, disconnect } = useConnection();
  const [attempt, setAttempt] = useState(0);

  // Latest functions without re-running the effect (UIKit recreates them on some renders).
  const latest = useRef({ connect, disconnect, fetchSession });
  useEffect(() => {
    latest.current = { connect, disconnect, fetchSession };
  }, [connect, disconnect, fetchSession]);

  useEffect(() => {
    const refreshUnread = () =>
      fetchTotalUnread(sdk)
        .then((n) => dispatch(totalUnreadChanged(n)))
        .catch(() => undefined);

    const controller = createConnectionController({
      expectedUserId: user.id,
      expectedAppId: getConfig().sendbirdAppId,
      fetchSession: () => latest.current.fetchSession(),
      connect: (userId, accessToken) => latest.current.connect(userId, { accessToken }),
      disconnect: () => latest.current.disconnect(),
      addHandlers: (key) =>
        addChatEventHandlers(sdk, key, {
          onReconnecting: () => dispatch(connectionChanged({ status: 'reconnecting' })),
          onReconnected: () => {
            dispatch(connectionChanged({ status: 'connected' }));
            void refreshUnread();
          },
          onReconnectFailed: () =>
            dispatch(connectionChanged({ status: 'error', error: "Connection lost. We'll retry when you're back online." })),
          onTotalUnreadChanged: (n) => dispatch(totalUnreadChanged(n)),
        }),
      removeHandlers: (key) => removeChatEventHandlers(sdk, key),
      onStatus: (status, error) => dispatch(connectionChanged({ status, error })),
      onConnected: () => void refreshUnread(),
    });

    void controller.start();
    return () => {
      void controller.stop();
    };
  }, [sdk, user.id, attempt, dispatch]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { retry };
}
