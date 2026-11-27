import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { AuthSession, Me } from '@/types/api';

/**
 * Who is signed in. Serializable only.
 * The access token lives in memory (here) and is never persisted; the refresh token lives in SecureStore.
 *
 * - `restoring`: launch, checking SecureStore / refreshing. Navigation waits, so the login screen never flashes.
 * - `restoreFailed`: a refresh token exists but the server couldn't be reached. The token is kept so Retry works.
 */
export type AuthStatus = 'restoring' | 'authenticated' | 'unauthenticated' | 'restoreFailed';

export type SignOutReason = 'user' | 'expired';

export interface AuthState {
  status: AuthStatus;
  user: Me | null;
  accessToken: string | null;
  /** Shown once on the login screen, e.g. after the session expired. */
  notice: string | null;
  restoreError: string | null;
}

export const initialAuthState: AuthState = {
  status: 'restoring',
  user: null,
  accessToken: null,
  notice: null,
  restoreError: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState: initialAuthState,
  reducers: {
    sessionStarted(state, action: PayloadAction<AuthSession>) {
      state.status = 'authenticated';
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.notice = null;
      state.restoreError = null;
    },
    userUpdated(state, action: PayloadAction<Me>) {
      state.user = action.payload;
    },
    signedOut(state, action: PayloadAction<{ reason: SignOutReason } | undefined>) {
      state.status = 'unauthenticated';
      state.user = null;
      state.accessToken = null;
      state.restoreError = null;
      state.notice = action.payload?.reason === 'expired' ? 'Your session has expired. Please sign in again.' : null;
    },
    restoreStarted(state) {
      state.status = 'restoring';
      state.restoreError = null;
    },
    restoreFailed(state, action: PayloadAction<string>) {
      state.status = 'restoreFailed';
      state.restoreError = action.payload;
    },
    noticeDismissed(state) {
      state.notice = null;
    },
  },
});

export const { sessionStarted, userUpdated, signedOut, restoreStarted, restoreFailed, noticeDismissed } =
  authSlice.actions;
export const authReducer = authSlice.reducer;

export type WithAuth = { auth: AuthState };
export const selectAuthStatus = (s: WithAuth) => s.auth.status;
export const selectCurrentUser = (s: WithAuth) => s.auth.user;
export const selectAccessToken = (s: WithAuth) => s.auth.accessToken;
export const selectIsSignedIn = (s: WithAuth) => s.auth.status === 'authenticated' && s.auth.user !== null;
