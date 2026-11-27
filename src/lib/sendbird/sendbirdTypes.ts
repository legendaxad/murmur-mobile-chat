import type { SendbirdSession } from '@/types/api';

/** Asks the backend for a fresh Sendbird session token for the signed-in user. */
export type FetchSendbirdSession = () => Promise<SendbirdSession>;

/** Channel custom types set by the backend (backend/src/lib/sendbird/channels.ts). */
export const ChannelCustomType = {
  DIRECT: 'direct',
  GROUP: 'group',
} as const;

export class ChatIdentityError extends Error {
  constructor() {
    super('Chat session does not match the signed-in account.');
    this.name = 'ChatIdentityError';
  }
}
