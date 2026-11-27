import {
  createApi,
  fetchBaseQuery,
  type BaseQueryApi,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
  type FetchBaseQueryMeta,
} from '@reduxjs/toolkit/query/react';

import { getConfig } from '@/config/env';
import { sessionStarted, signedOut, type WithAuth } from '@/features/auth/authSlice';
import { secureStorage } from '@/services/storage/secureStorage';
import type { ApiEnvelope, AuthSession } from '@/types/api';
import { createLogger } from '@/utils/logger';

import { API_TAG_TYPES } from './apiTags';
import { parseRefreshCookie, refreshCookieHeader } from './refreshCookie';

const log = createLogger('api');

type Args = string | FetchArgs;
type Result = Awaited<ReturnType<BaseQueryFn<Args, unknown, FetchBaseQueryError, object, FetchBaseQueryMeta>>>;

const REQUEST_TIMEOUT_MS = 15_000;

/** Endpoints whose responses carry the refresh cookie. */
const SESSION_ENDPOINTS = new Set(['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout']);
/** Endpoints that need the refresh token sent back. */
const COOKIE_ENDPOINTS = new Set(['/auth/refresh', '/auth/logout']);
/** A 401 from these must never trigger a refresh (prevents loops). */
const NO_REAUTH = SESSION_ENDPOINTS;

const pathOf = (args: Args) => (typeof args === 'string' ? args : args.url).split('?')[0] ?? '';

let rawBaseQuery: ReturnType<typeof fetchBaseQuery> | null = null;
/** Created lazily so a config error surfaces on the config screen instead of crashing at import time. */
const getRawBaseQuery = () =>
  (rawBaseQuery ??= fetchBaseQuery({
    baseUrl: getConfig().apiBaseUrl,
    timeout: REQUEST_TIMEOUT_MS,
    // React Native has no browser cookie semantics we can control. Never let the platform cookie jar
    // keep a second, unmanaged copy of the refresh token: we send it explicitly when needed.
    credentials: 'omit',
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as WithAuth).auth.accessToken;
      if (token && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`);
      headers.set('X-Requested-With', 'fetch'); // CSRF guard required by /auth/refresh and /auth/logout
      headers.set('Accept', 'application/json');
      return headers;
    },
  }));

/**
 * Adds the stored refresh token to /auth/refresh and /auth/logout, and persists the rotated token
 * from every session response before returning, so a following refresh always uses the newest one.
 */
export async function sessionAwareQuery(args: Args, api: BaseQueryApi, extra: object): Promise<Result> {
  const path = pathOf(args);
  let request: Args = args;

  if (COOKIE_ENDPOINTS.has(path)) {
    const refreshToken = await secureStorage.getRefreshToken();
    if (refreshToken) {
      const base: FetchArgs = typeof args === 'string' ? { url: args } : args;
      const headers = new Headers(base.headers as HeadersInit | undefined);
      headers.set('Cookie', refreshCookieHeader(refreshToken));
      request = { ...base, headers };
    }
  }

  const result = await getRawBaseQuery()(request, api, extra);

  if (SESSION_ENDPOINTS.has(path)) {
    const change = parseRefreshCookie(result.meta?.response?.headers.get('set-cookie'));
    if (change?.kind === 'set') {
      await secureStorage.setRefreshToken(change.value);
    } else if (change?.kind === 'cleared' || path === '/auth/logout') {
      await secureStorage.clearRefreshToken();
    } else if (result.data && path !== '/auth/logout') {
      // Session works in memory but cannot be refreshed or restored. See docs/backend-api-audit.md §3.
      log.warn('Session response had no readable refresh cookie; session will end when the access token expires.');
    }
  }
  return result;
}

export type RefreshOutcome =
  | { ok: true; session: AuthSession }
  | { ok: false; reason: 'no-token' | 'rejected' | 'network' };

let refreshInFlight: Promise<RefreshOutcome> | null = null;

/**
 * Exchanges the stored refresh token for a new session. Concurrent callers share one request, which
 * matters because the backend rotates the token and treats reuse as theft.
 * Does not sign out: callers decide what a failure means.
 */
export function refreshSession(api: Pick<BaseQueryApi, 'dispatch' | 'getState'> & Partial<BaseQueryApi>): Promise<RefreshOutcome> {
  refreshInFlight ??= (async (): Promise<RefreshOutcome> => {
    if (!(await secureStorage.getRefreshToken())) return { ok: false, reason: 'no-token' };

    const res = await sessionAwareQuery({ url: '/auth/refresh', method: 'POST' }, api as BaseQueryApi, {});
    if (res.data) {
      const session = (res.data as ApiEnvelope<AuthSession>).data;
      api.dispatch(sessionStarted(session));
      return { ok: true, session };
    }
    const status = res.error?.status;
    if (status === 401 || status === 403) {
      await secureStorage.clearRefreshToken();
      return { ok: false, reason: 'rejected' };
    }
    // Offline, timeout, 5xx, 429: the token may still be valid. Keep it.
    return { ok: false, reason: 'network' };
  })().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

/** On a 401, refresh once and retry the original request once. */
export const baseQueryWithReauth: BaseQueryFn<Args, unknown, FetchBaseQueryError> = async (args, api, extra) => {
  const tokenAtStart = (api.getState() as WithAuth).auth.accessToken;
  let result = await sessionAwareQuery(args, api, extra);

  if (result.error?.status !== 401 || NO_REAUTH.has(pathOf(args)) || !tokenAtStart) return result;

  // Another request may already have refreshed while this one was in flight.
  const current = (api.getState() as WithAuth).auth.accessToken;
  if (current && current !== tokenAtStart) return sessionAwareQuery(args, api, extra);

  const outcome = await refreshSession(api);
  if (outcome.ok) {
    result = await sessionAwareQuery(args, api, extra);
  } else if (outcome.reason !== 'network') {
    api.dispatch(signedOut({ reason: 'expired' }));
  }
  return result;
};

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: API_TAG_TYPES,
  refetchOnReconnect: true,
  endpoints: () => ({}),
});

/** Unwraps the backend's `{ data }` envelope. */
export const unwrap = <T,>(res: ApiEnvelope<T>): T => res.data;

/** Test hook: resets module state between tests. */
export const __resetBaseApiForTests = () => {
  rawBaseQuery = null;
  refreshInFlight = null;
};
