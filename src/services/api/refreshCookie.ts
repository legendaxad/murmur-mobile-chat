/**
 * The backend only returns the refresh token as the `sb_rt` cookie (see docs/backend-api-audit.md §3).
 * React Native exposes `Set-Cookie` to JS, so the app reads it, keeps it in SecureStore and sends it back
 * explicitly. iOS may join several Set-Cookie headers with ", ", and `Expires=` dates also contain commas,
 * so the parser anchors on the cookie name instead of splitting on commas.
 */

export const REFRESH_COOKIE_NAME = 'sb_rt';

export type RefreshCookieChange = { kind: 'set'; value: string } | { kind: 'cleared' };

const COOKIE_RE = new RegExp(`(?:^|[;,]\\s*)${REFRESH_COOKIE_NAME}=([^;,\\s]*)`);
// Token alphabet issued by the backend: base64url.
const TOKEN_RE = /^[A-Za-z0-9_-]{16,512}$/;

export function parseRefreshCookie(setCookieHeader: string | null | undefined): RefreshCookieChange | null {
  if (!setCookieHeader) return null;
  const match = COOKIE_RE.exec(setCookieHeader);
  if (!match) return null;

  let value = match[1] ?? '';
  try {
    value = decodeURIComponent(value);
  } catch {
    return null;
  }
  if (value === '') return { kind: 'cleared' };
  return TOKEN_RE.test(value) ? { kind: 'set', value } : null;
}

export const refreshCookieHeader = (token: string) => `${REFRESH_COOKIE_NAME}=${encodeURIComponent(token)}`;
