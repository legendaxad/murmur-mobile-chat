import { baseApi, unwrap } from '@/services/api/baseApi';
import type { ConversationRef } from '@/types/api';

/**
 * Channels are created and joined ONLY through the backend, which enforces blocks, DM policy and
 * contacts-only groups. UIKit's own create/invite flows are not used because they would bypass these rules.
 */
export const conversationsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** Returns the existing 1:1 channel if there is one (distinct channel). */
    createDirect: build.mutation<ConversationRef, string>({
      query: (userId) => ({ url: '/conversations/direct', method: 'POST', body: { userId } }),
      transformResponse: unwrap<ConversationRef>,
    }),
    createGroup: build.mutation<ConversationRef, { name: string; memberIds: string[] }>({
      query: (body) => ({ url: '/conversations/groups', method: 'POST', body }),
      transformResponse: unwrap<ConversationRef>,
    }),
    addMembers: build.mutation<void, { channelUrl: string; userIds: string[] }>({
      query: ({ channelUrl, userIds }) => ({
        url: `/conversations/${encodeURIComponent(channelUrl)}/members`,
        method: 'POST',
        body: { userIds },
      }),
    }),
  }),
});

export const { useCreateDirectMutation, useCreateGroupMutation, useAddMembersMutation } = conversationsApi;
