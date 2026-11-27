import { ConnectionHandler, UserEventHandler } from '@sendbird/chat';
import type { SendbirdChatSDK } from '@sendbird/uikit-utils';

export interface ChatEventCallbacks {
  onReconnecting: () => void;
  onReconnected: () => void;
  onReconnectFailed: () => void;
  onTotalUnreadChanged: (count: number) => void;
}

/** App-wide SDK handlers. Registered and removed under one key so they can never be duplicated. */
export function addChatEventHandlers(sdk: SendbirdChatSDK, key: string, cb: ChatEventCallbacks) {
  sdk.addConnectionHandler(
    key,
    new ConnectionHandler({
      onReconnectStarted: cb.onReconnecting,
      onReconnectSucceeded: cb.onReconnected,
      onReconnectFailed: cb.onReconnectFailed,
    }),
  );
  sdk.addUserEventHandler(
    key,
    new UserEventHandler({
      onTotalUnreadMessageCountChanged: (count) => cb.onTotalUnreadChanged(count.groupChannelCount),
    }),
  );
}

export function removeChatEventHandlers(sdk: SendbirdChatSDK, key: string) {
  sdk.removeConnectionHandler(key);
  sdk.removeUserEventHandler(key);
}

export async function fetchTotalUnread(sdk: SendbirdChatSDK): Promise<number> {
  return sdk.groupChannel.getTotalUnreadMessageCount();
}
