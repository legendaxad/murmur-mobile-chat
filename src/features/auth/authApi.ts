import { baseApi, unwrap } from '@/services/api/baseApi';
import { ApiTags } from '@/services/api/apiTags';
import type { ApiEnvelope, AuthSession, LoginBody, Me, RegisterBody, SendbirdSession } from '@/types/api';

import { sessionStarted } from './authSlice';

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    login: build.mutation<AuthSession, LoginBody>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
      transformResponse: unwrap<AuthSession>,
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const res = await queryFulfilled.catch(() => null);
        if (res) dispatch(sessionStarted(res.data));
      },
    }),
    register: build.mutation<AuthSession, RegisterBody>({
      query: (body) => ({ url: '/auth/register', method: 'POST', body }),
      transformResponse: unwrap<AuthSession>,
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const res = await queryFulfilled.catch(() => null);
        if (res) dispatch(sessionStarted(res.data));
      },
    }),
    /** Revokes the refresh token server-side (sent explicitly by the base query). */
    logout: build.mutation<void, void>({
      query: () => ({ url: '/auth/logout', method: 'POST' }),
    }),
    me: build.query<Me, void>({
      query: () => '/auth/me',
      transformResponse: unwrap<Me>,
      providesTags: [ApiTags.Me],
    }),
    /** Never cached: each (re)connect asks for a fresh Sendbird session token. */
    sendbirdSession: build.query<SendbirdSession, void>({
      query: () => '/sendbird/session-token',
      transformResponse: (res: ApiEnvelope<SendbirdSession>) => res.data,
      keepUnusedDataFor: 0,
    }),
  }),
});

export const { useLoginMutation, useRegisterMutation, useMeQuery } = authApi;
