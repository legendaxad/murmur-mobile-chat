import { ConfigError, parseConfig } from '@/config/env';

const APP_ID = '6A1B2C3D-0000-4000-8000-00000000ABCD';

describe('parseConfig', () => {
  it('normalizes the origin and derives the /api base URL', () => {
    expect(parseConfig({ apiUrl: 'https://api.example.com/api/', sendbirdAppId: APP_ID }, false)).toEqual({
      apiOrigin: 'https://api.example.com',
      apiBaseUrl: 'https://api.example.com/api',
      sendbirdAppId: APP_ID,
    });
  });

  it('requires HTTPS outside development', () => {
    expect(() => parseConfig({ apiUrl: 'http://api.example.com', sendbirdAppId: APP_ID }, false)).toThrow(ConfigError);
  });

  it('allows plain HTTP to a LAN backend in development', () => {
    expect(parseConfig({ apiUrl: 'http://192.168.0.10:7722', sendbirdAppId: APP_ID }, true).apiBaseUrl).toBe(
      'http://192.168.0.10:7722/api',
    );
  });

  it('rejects missing or malformed values', () => {
    expect(() => parseConfig({ apiUrl: '', sendbirdAppId: APP_ID }, true)).toThrow(/EXPO_PUBLIC_API_URL/);
    expect(() => parseConfig({ apiUrl: 'ftp://x', sendbirdAppId: APP_ID }, true)).toThrow(/http/);
    expect(() => parseConfig({ apiUrl: 'https://x.com', sendbirdAppId: 'nope' }, true)).toThrow(/SENDBIRD_APP_ID/);
  });
});
