import { userUpdated } from '@/features/auth/authSlice';
import { ApiTags } from '@/services/api/apiTags';
import { baseApi, unwrap } from '@/services/api/baseApi';
import type { Me, Profile, SearchUser, UpdateMeBody } from '@/types/api';

export const usersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** Backend returns at most 20 discoverable users, excluding self and blocked users. */
    searchUsers: build.query<SearchUser[], string>({
      query: (q) => ({ url: '/users/search', params: { q } }),
      transformResponse: unwrap<SearchUser[]>,
      providesTags: [ApiTags.Search],
      keepUnusedDataFor: 30,
    }),
    profile: build.query<Profile, string>({
      query: (id) => `/users/${encodeURIComponent(id)}`,
      transformResponse: unwrap<Profile>,
      providesTags: (_r, _e, id) => [{ type: ApiTags.Profile, id }],
    }),
    updateMe: build.mutation<Me, UpdateMeBody>({
      query: (body) => ({ url: '/users/me', method: 'PATCH', body }),
      transformResponse: unwrap<Me>,
      invalidatesTags: [ApiTags.Me],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const res = await queryFulfilled.catch(() => null);
        if (res) dispatch(userUpdated(res.data));
      },
    }),
  }),
});

export const { useSearchUsersQuery, useProfileQuery, useUpdateMeMutation } = usersApi;
