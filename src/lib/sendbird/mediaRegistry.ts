import type { SendbirdFileMessage } from '@sendbird/uikit-utils';

/**
 * Route params must be strings, and SDK message objects must not go into Redux. The channel screen
 * parks the tapped file message here and passes only its id to the viewer route.
 * Holds at most a handful of entries; the viewer removes its entry on close.
 */
interface Entry {
  message: SendbirdFileMessage;
  deleteMessage: () => Promise<void>;
}

const MAX_ENTRIES = 5;
const entries = new Map<string, Entry>();

export const mediaRegistry = {
  put(message: SendbirdFileMessage, deleteMessage: () => Promise<void>): string {
    const id = String(message.messageId || message.reqId);
    entries.delete(id);
    entries.set(id, { message, deleteMessage });
    while (entries.size > MAX_ENTRIES) {
      const oldest = entries.keys().next().value;
      if (oldest === undefined) break;
      entries.delete(oldest);
    }
    return id;
  },
  get: (id: string) => entries.get(id) ?? null,
  remove: (id: string) => void entries.delete(id),
  clear: () => entries.clear(),
};
