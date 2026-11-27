import type { SendbirdSession } from '@/types/api';
import { createLogger } from '@/utils/logger';

import { ChatIdentityError, type FetchSendbirdSession } from './sendbirdTypes';

const log = createLogger('sendbird.connection');

export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'error';

export interface ConnectionDeps {
  /** The signed-in user's id. The Sendbird user id must equal it (backend: Sendbird user id = Mongo _id). */
  expectedUserId: string;
  expectedAppId: string;
  fetchSession: FetchSendbirdSession;
  connect: (userId: string, accessToken: string) => Promise<unknown>;
  disconnect: () => Promise<unknown>;
  /** Registers SDK event handlers under `key`. Must be idempotent per key. */
  addHandlers: (key: string) => void;
  removeHandlers: (key: string) => void;
  onStatus: (status: ConnectionStatus, error?: string) => void;
  onConnected?: () => void;
}

export interface ConnectionController {
  start(): Promise<void>;
  stop(): Promise<void>;
}

let handlerSeq = 0;

/**
 * One connection attempt per `start()`. A generation counter makes every in-flight step check that it's
 * still current, so a late `connect()` after sign-out or unmount is immediately disconnected and never
 * reports "connected". Handlers are registered once per controller and always removed on stop.
 */
export function createConnectionController(deps: ConnectionDeps): ConnectionController {
  const handlerKey = `app-connection-${++handlerSeq}`;
  let generation = 0;
  let handlersAdded = false;

  const isCurrent = (gen: number) => gen === generation;

  return {
    async start() {
      const gen = ++generation;
      deps.onStatus('connecting');

      if (!handlersAdded) {
        deps.addHandlers(handlerKey);
        handlersAdded = true;
      }

      let session: SendbirdSession;
      try {
        session = await deps.fetchSession();
      } catch (err) {
        if (!isCurrent(gen)) return;
        log.warn('could not get a chat session', { err });
        deps.onStatus('error', "Couldn't start chat. Check your connection and try again.");
        return;
      }
      if (!isCurrent(gen)) return;

      if (session.userId !== deps.expectedUserId || session.appId !== deps.expectedAppId) {
        log.error('chat identity mismatch', { sameUser: session.userId === deps.expectedUserId });
        deps.onStatus('error', new ChatIdentityError().message);
        return;
      }

      try {
        await deps.connect(deps.expectedUserId, session.token);
      } catch (err) {
        if (!isCurrent(gen)) return;
        log.warn('connect failed', { err });
        deps.onStatus('error', "Couldn't connect to chat. Please try again.");
        return;
      }

      if (!isCurrent(gen)) {
        await deps.disconnect().catch(() => undefined);
        return;
      }
      deps.onStatus('connected');
      deps.onConnected?.();
    },

    async stop() {
      generation++;
      if (handlersAdded) {
        deps.removeHandlers(handlerKey);
        handlersAdded = false;
      }
      await deps.disconnect().catch((err: unknown) => log.warn('disconnect failed', { err }));
    },
  };
}
