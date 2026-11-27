import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Extends app.json with build-variant specific settings.
 *
 * APP_VARIANT is set per build profile in eas.json (and defaults to "development" for local runs).
 * Only development builds may talk to a plain-HTTP API on the local network; preview and production
 * builds must use HTTPS, and Android cleartext traffic / iOS local networking exceptions are off.
 */
const variant = process.env.APP_VARIANT ?? 'development';
const isDev = variant === 'development';

export default ({ config }: ConfigContext): ExpoConfig => {
  const plugins = (config.plugins ?? []).filter((p) => p !== 'expo-build-properties');

  return {
    ...config,
    name: config.name ?? 'sendbird-mobile',
    slug: config.slug ?? 'sendbird-mobile',
    ios: {
      ...config.ios,
      infoPlist: {
        ...config.ios?.infoPlist,
        // Development only: allow http:// to LAN addresses (the local backend). Never in production.
        ...(isDev ? { NSAppTransportSecurity: { NSAllowsLocalNetworking: true } } : {}),
      },
    },
    plugins: [
      ...plugins,
      [
        'expo-build-properties',
        {
          android: { usesCleartextTraffic: isDev },
        },
      ],
    ],
    extra: {
      ...config.extra,
      appVariant: variant,
    },
  };
};
