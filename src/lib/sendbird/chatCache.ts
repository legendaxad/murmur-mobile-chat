import * as Crypto from 'expo-crypto';
import { createMMKV, type MMKV } from 'react-native-mmkv';

import { secureStorage } from '@/services/storage/secureStorage';

/**
 * Sendbird's local message cache (required by UIKit). It holds message history, so it is:
 *  - encrypted (AES-256) with a random key kept in SecureStore,
 *  - namespaced per user,
 *  - wiped on every sign-out.
 */

let current: { userId: string; storage: MMKV } | null = null;

const toHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

export async function openChatCache(userId: string): Promise<MMKV> {
  if (current?.userId === userId) return current.storage;
  current?.storage.clearAll();

  let key = await secureStorage.getChatCacheKey();
  const isNewKey = !key;
  if (!key) {
    key = toHex(Crypto.getRandomBytes(16)); // 32 chars, used as the AES-256 key
    await secureStorage.setChatCacheKey(key);
  }

  const storage = createMMKV({ id: `sendbird-cache.${userId}`, encryptionKey: key, encryptionType: 'AES-256' });
  // Anything left from an older key is unreadable: start clean instead of feeding garbage to the SDK.
  if (isNewKey) storage.clearAll();

  current = { userId, storage };
  return storage;
}

export async function clearChatCache(): Promise<void> {
  current?.storage.clearAll();
  current = null;
  await secureStorage.clearChatCacheKey();
}
