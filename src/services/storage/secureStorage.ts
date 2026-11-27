import * as SecureStore from 'expo-secure-store';

/**
 * The only persistent store for credentials (Keychain on iOS, Keystore-encrypted on Android).
 * `THIS_DEVICE_ONLY` keeps items out of iCloud Keychain sync and device-to-device migration;
 * `AFTER_FIRST_UNLOCK` lets a background refresh read them while the phone is locked.
 */
const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

export const SecureKeys = {
  REFRESH_TOKEN: 'auth.refreshToken',
  /** Encrypts the Sendbird local message cache (MMKV). */
  CHAT_CACHE_KEY: 'chat.cacheKey',
} as const;

type SecureKey = (typeof SecureKeys)[keyof typeof SecureKeys];

async function get(key: SecureKey): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key, OPTIONS);
  } catch {
    // Unreadable item (e.g. Keystore key invalidated after a device security change). Treat as absent
    // and delete it so the next login can write a fresh value.
    await SecureStore.deleteItemAsync(key, OPTIONS).catch(() => undefined);
    return null;
  }
}

async function set(key: SecureKey, value: string): Promise<void> {
  await SecureStore.setItemAsync(key, value, OPTIONS);
}

async function remove(key: SecureKey): Promise<void> {
  await SecureStore.deleteItemAsync(key, OPTIONS);
}

export const secureStorage = {
  getRefreshToken: () => get(SecureKeys.REFRESH_TOKEN),
  setRefreshToken: (token: string) => set(SecureKeys.REFRESH_TOKEN, token),
  clearRefreshToken: () => remove(SecureKeys.REFRESH_TOKEN),

  getChatCacheKey: () => get(SecureKeys.CHAT_CACHE_KEY),
  setChatCacheKey: (key: string) => set(SecureKeys.CHAT_CACHE_KEY, key),
  clearChatCacheKey: () => remove(SecureKeys.CHAT_CACHE_KEY),
};
