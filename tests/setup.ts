/* eslint-disable @typescript-eslint/no-require-imports */

// Public config for tests (never real values).
process.env.EXPO_PUBLIC_API_URL = 'https://api.test.local';
process.env.EXPO_PUBLIC_SENDBIRD_APP_ID = '00000000-0000-4000-8000-000000000000';

// In-memory SecureStore that records the options used, so tests can assert on them.
jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  const calls: { op: string; key: string; options?: unknown }[] = [];
  return {
    AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 'AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY',
    getItemAsync: jest.fn(async (key: string, options?: unknown) => {
      calls.push({ op: 'get', key, options });
      return store.get(key) ?? null;
    }),
    setItemAsync: jest.fn(async (key: string, value: string, options?: unknown) => {
      calls.push({ op: 'set', key, options });
      store.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string, options?: unknown) => {
      calls.push({ op: 'delete', key, options });
      store.delete(key);
    }),
    __store: store,
    __calls: calls,
  };
});

jest.mock('@react-native-community/netinfo', () =>
  require('@react-native-community/netinfo/jest/netinfo-mock.js'),
);

jest.mock('react-native-mmkv', () => {
  const instances = new Map<string, Map<string, string>>();
  return {
    createMMKV: jest.fn((config?: { id?: string }) => {
      const id = config?.id ?? 'default';
      const data = instances.get(id) ?? new Map<string, string>();
      instances.set(id, data);
      return {
        getString: (k: string) => data.get(k),
        set: (k: string, v: string) => void data.set(k, v),
        remove: (k: string) => data.delete(k),
        getAllKeys: () => [...data.keys()],
        clearAll: () => data.clear(),
      };
    }),
    __instances: instances,
  };
});

jest.mock('expo-crypto', () => ({
  getRandomBytes: (n: number) => Uint8Array.from({ length: n }, (_, i) => (i * 37 + 11) % 256),
}));
