import * as SecureStore from 'expo-secure-store';

import { SecureKeys, secureStorage } from '@/services/storage/secureStorage';

const mock = SecureStore as unknown as {
  __store: Map<string, string>;
  __calls: { op: string; key: string; options?: { keychainAccessible?: unknown } }[];
  getItemAsync: jest.Mock;
};

beforeEach(() => {
  mock.__store.clear();
  mock.__calls.length = 0;
});

describe('secureStorage', () => {
  it('round-trips the refresh token in SecureStore under a fixed key', async () => {
    await secureStorage.setRefreshToken('token-1');
    expect(mock.__store.get(SecureKeys.REFRESH_TOKEN)).toBe('token-1');
    await expect(secureStorage.getRefreshToken()).resolves.toBe('token-1');
    await secureStorage.clearRefreshToken();
    await expect(secureStorage.getRefreshToken()).resolves.toBeNull();
  });

  it('always uses device-only keychain accessibility', async () => {
    await secureStorage.setRefreshToken('t');
    await secureStorage.getRefreshToken();
    await secureStorage.clearRefreshToken();
    expect(mock.__calls.length).toBe(3);
    for (const c of mock.__calls) expect(c.options?.keychainAccessible).toBe(SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY);
  });

  it('treats an unreadable item as absent and deletes it', async () => {
    mock.__store.set(SecureKeys.REFRESH_TOKEN, 'corrupt');
    mock.getItemAsync.mockRejectedValueOnce(new Error('Could not decrypt'));
    await expect(secureStorage.getRefreshToken()).resolves.toBeNull();
    expect(mock.__store.has(SecureKeys.REFRESH_TOKEN)).toBe(false);
  });

  it('keeps the chat cache key separate from the refresh token', async () => {
    await secureStorage.setRefreshToken('rt');
    await secureStorage.setChatCacheKey('ck');
    await secureStorage.clearChatCacheKey();
    await expect(secureStorage.getRefreshToken()).resolves.toBe('rt');
    await expect(secureStorage.getChatCacheKey()).resolves.toBeNull();
  });
});
