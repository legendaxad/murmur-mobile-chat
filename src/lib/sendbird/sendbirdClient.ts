import { SessionHandler } from '@sendbird/chat';
import type { SendbirdChatSDK } from '@sendbird/uikit-utils';

import { createLogger } from '@/utils/logger';

import type { FetchSendbirdSession } from './sendbirdTypes';

const log = createLogger('sendbird');

export interface SessionCallbacks {
  fetchSession: FetchSendbirdSession;
  onSessionClosed: () => void;
  onSessionError: () => void;
}

/**
 * Installs the session handler on a new SDK instance (passed to UIKit's `chatOptions.onInitialized`).
 * Sendbird calls `onSessionTokenRequired` before the session token expires; the token is renewed through
 * the backend, never with the master API token and never with the app JWT.
 */
export function configureSdk(sdk: SendbirdChatSDK, callbacks: () => SessionCallbacks): SendbirdChatSDK {
  sdk.setSessionHandler(
    new SessionHandler({
      onSessionTokenRequired: (resolve, reject) => {
        callbacks()
          .fetchSession()
          .then((s) => resolve(s.token))
          .catch((err: unknown) => {
            log.warn('session token renewal failed', { err });
            reject(err instanceof Error ? err : new Error('Session renewal failed'));
          });
      },
      onSessionClosed: () => callbacks().onSessionClosed(),
      onSessionError: (err) => {
        log.warn('session error', { err });
        callbacks().onSessionError();
      },
      onSessionRefreshed: () => log.debug('session refreshed'),
    }),
  );
  return sdk;
}
