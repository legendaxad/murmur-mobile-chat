import { DarkUIKitTheme, LightUIKitTheme } from '@sendbird/uikit-react-native-foundation';
import { SendbirdUIKitContainer } from '@sendbird/uikit-react-native';
import type { MMKV } from 'react-native-mmkv';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { ErrorState, LoadingState } from '@/components/ui';
import { getConfig } from '@/config/env';
import { authApi } from '@/features/auth/authApi';
import { openChatCache } from '@/lib/sendbird/chatCache';
import { getPlatformServices } from '@/lib/sendbird/platformServices';
import { configureSdk, type SessionCallbacks } from '@/lib/sendbird/sendbirdClient';
import type { FetchSendbirdSession } from '@/lib/sendbird/sendbirdTypes';
import { useAppDispatch } from '@/store/hooks';
import type { Me } from '@/types/api';
import { createLogger } from '@/utils/logger';

import { connectionChanged } from '../messagingSlice';
import { useChatConnection } from '../hooks/useChatConnection';

const log = createLogger('chat');

interface ChatContextValue {
  retry: () => void;
}
const ChatContext = createContext<ChatContextValue | null>(null);

export const useChatControls = (): ChatContextValue => {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChatControls must be used inside ChatProvider');
  return ctx;
};

/**
 * Owns the Sendbird UIKit container for the signed-in user. Mounted only inside the authenticated
 * route group, so signing out unmounts it, which disconnects and drops the SDK instance.
 */
export function ChatProvider({ user, children }: { user: Me; children: ReactNode }) {
  const dispatch = useAppDispatch();
  const scheme = useColorScheme();
  const [storage, setStorage] = useState<MMKV | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [storageAttempt, setStorageAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    openChatCache(user.id)
      .then((s) => active && setStorage(s))
      .catch((err: unknown) => {
        log.error('chat cache unavailable', { err });
        if (active) setStorageError("Couldn't prepare chat storage on this device.");
      });
    return () => {
      active = false;
    };
  }, [user.id, storageAttempt]);

  const fetchSession: FetchSendbirdSession = useCallback(
    () =>
      dispatch(authApi.endpoints.sendbirdSession.initiate(undefined, { subscribe: false, forceRefetch: true })).unwrap(),
    [dispatch],
  );

  // The SDK keeps the session handler for its lifetime; route its callbacks through a ref so they stay current.
  const callbacksRef = useRef<SessionCallbacks>({
    fetchSession,
    onSessionClosed: () => dispatch(connectionChanged({ status: 'error', error: 'Your chat session ended.' })),
    onSessionError: () => dispatch(connectionChanged({ status: 'error', error: "Couldn't renew your chat session." })),
  });
  useEffect(() => {
    callbacksRef.current.fetchSession = fetchSession;
  }, [fetchSession]);

  const chatOptions = useMemo(
    () =>
      storage
        ? {
            localCacheStorage: storage,
            onInitialized: (sdk: Parameters<typeof configureSdk>[0]) => configureSdk(sdk, () => callbacksRef.current),
            // No APNs/FCM setup yet (docs/push-notifications.md). Don't register device tokens.
            enableAutoPushTokenRegistration: false,
            // The backend owns nicknames (displayName); never overwrite them from the client.
            enableUseUserIdForNickname: false,
            enableImageCompression: true,
          }
        : null,
    [storage],
  );

  const retryStorage = () => {
    setStorageError(null);
    setStorageAttempt((n) => n + 1);
  };

  if (storageError) return <ErrorState message={storageError} onRetry={retryStorage} />;
  // False positive: callbacksRef is read only inside the SDK's onInitialized callback, never during render.
  // eslint-disable-next-line react-hooks/refs
  if (!chatOptions) return <LoadingState label="Preparing chat" />;

  return (
    <SendbirdUIKitContainer
      appId={getConfig().sendbirdAppId}
      chatOptions={chatOptions}
      platformServices={getPlatformServices()}
      uikitOptions={{
        // UIKit's profile card can start a DM through the SDK, bypassing the backend's DM rules.
        common: { enableUsingDefaultUserProfile: false },
        groupChannel: {
          enableTypingIndicator: true,
          enableReactions: true,
          enableMention: true,
          enableVoiceMessage: true,
          enableOgtag: true,
          replyType: 'quote_reply',
        },
        groupChannelList: { enableTypingIndicator: true, enableMessageReceiptStatus: true },
        groupChannelSettings: { enableMessageSearch: false },
      }}
      styles={{ theme: scheme === 'dark' ? DarkUIKitTheme : LightUIKitTheme, statusBarTranslucent: true }}
      errorBoundary={{ onError: ({ error }) => log.error('UIKit render error', { error }) }}
    >
      <ChatConnection user={user} fetchSession={fetchSession}>
        {children}
      </ChatConnection>
    </SendbirdUIKitContainer>
  );
}

function ChatConnection({
  user,
  fetchSession,
  children,
}: {
  user: Me;
  fetchSession: FetchSendbirdSession;
  children: ReactNode;
}) {
  const { retry } = useChatConnection(user, fetchSession);
  const value = useMemo(() => ({ retry }), [retry]);
  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}
