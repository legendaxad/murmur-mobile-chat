/**
 * Public runtime configuration. Expo inlines `process.env.EXPO_PUBLIC_*` at build time, and only
 * when accessed with dot syntax, so each variable is read explicitly below.
 * Nothing secret may ever be added here.
 */

export interface AppConfig {
  /** Backend origin, e.g. https://api.example.com (no trailing slash, no /api). */
  apiOrigin: string;
  /** `${apiOrigin}/api` */
  apiBaseUrl: string;
  sendbirdAppId: string;
}

export class ConfigError extends Error {}

export function parseConfig(
  raw: { apiUrl?: string; sendbirdAppId?: string },
  isDev: boolean,
): AppConfig {
  const apiOrigin = (raw.apiUrl ?? '').trim().replace(/\/+$/, '').replace(/\/api$/, '');
  const sendbirdAppId = (raw.sendbirdAppId ?? '').trim();

  if (!apiOrigin) throw new ConfigError('EXPO_PUBLIC_API_URL is not set. Copy .env.example to .env.');
  if (!/^https?:\/\/[^\s/]+/i.test(apiOrigin)) throw new ConfigError('EXPO_PUBLIC_API_URL must be an http(s) URL.');
  if (!isDev && !apiOrigin.toLowerCase().startsWith('https://')) {
    throw new ConfigError('EXPO_PUBLIC_API_URL must use https:// outside development builds.');
  }
  if (!/^[0-9A-F-]{36}$/i.test(sendbirdAppId)) {
    throw new ConfigError('EXPO_PUBLIC_SENDBIRD_APP_ID is missing or malformed.');
  }

  return { apiOrigin, apiBaseUrl: `${apiOrigin}/api`, sendbirdAppId };
}

let cached: AppConfig | null = null;
let cachedError: ConfigError | null = null;

/** Throws ConfigError if the configuration is invalid. */
export function getConfig(): AppConfig {
  if (cached) return cached;
  if (cachedError) throw cachedError;
  try {
    cached = parseConfig(
      {
        apiUrl: process.env.EXPO_PUBLIC_API_URL,
        sendbirdAppId: process.env.EXPO_PUBLIC_SENDBIRD_APP_ID,
      },
      __DEV__,
    );
    return cached;
  } catch (err) {
    cachedError = err instanceof ConfigError ? err : new ConfigError(String(err));
    throw cachedError;
  }
}

/** Returns the config error, if any, without throwing (used to render a config error screen). */
export function getConfigError(): ConfigError | null {
  try {
    getConfig();
    return null;
  } catch (err) {
    return err as ConfigError;
  }
}
