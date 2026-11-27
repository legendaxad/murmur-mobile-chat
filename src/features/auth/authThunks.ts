import { createAsyncThunk } from '@reduxjs/toolkit';

import { refreshSession } from '@/services/api/baseApi';

import { authApi } from './authApi';
import { restoreFailed, restoreStarted, signedOut, type WithAuth } from './authSlice';

let restoreInFlight: Promise<unknown> | null = null;

/**
 * Restores the session on launch from the refresh token in SecureStore.
 * Single-flight, so a remount or a fast Retry tap never sends two refreshes (which the backend would
 * treat as token reuse).
 */
export const restoreSession = createAsyncThunk<void, void, { state: WithAuth }>(
  'auth/restoreSession',
  async (_arg, api) => {
    if (restoreInFlight) {
      await restoreInFlight;
      return;
    }
    const run = (async () => {
      api.dispatch(restoreStarted());
      const outcome = await refreshSession(api);
      if (outcome.ok) return;
      if (outcome.reason === 'network') {
        api.dispatch(restoreFailed("Can't reach the server. Check your connection and try again."));
      } else {
        api.dispatch(signedOut(outcome.reason === 'rejected' ? { reason: 'expired' } : undefined));
      }
    })();
    restoreInFlight = run;
    try {
      await run;
    } finally {
      restoreInFlight = null;
    }
  },
);

/**
 * Signs out: revokes the refresh token on the server (best effort; offline still signs out locally),
 * then clears local state. Credential and cache cleanup runs in the `signedOut` listener (store.ts).
 */
export const logout = createAsyncThunk('auth/logout', async (_arg, { dispatch }) => {
  await dispatch(authApi.endpoints.logout.initiate())
    .unwrap()
    .catch(() => undefined);
  dispatch(signedOut({ reason: 'user' }));
});
