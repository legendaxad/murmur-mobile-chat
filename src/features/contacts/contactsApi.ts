import { ApiTags } from '@/services/api/apiTags';
import { baseApi, unwrap } from '@/services/api/baseApi';
import type { ContactRequest, PublicUser } from '@/types/api';

const CONTACT_CHANGES = [ApiTags.Contacts, ApiTags.Requests, ApiTags.Search, ApiTags.Profile, ApiTags.Notifications];

export const contactsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    contacts: build.query<PublicUser[], void>({
      query: () => '/contacts',
      transformResponse: unwrap<PublicUser[]>,
      providesTags: [ApiTags.Contacts],
    }),
    contactRequests: build.query<ContactRequest[], void>({
      query: () => '/contacts/requests',
      transformResponse: unwrap<ContactRequest[]>,
      providesTags: [ApiTags.Requests],
    }),
    sendContactRequest: build.mutation<{ status: 'pending' | 'accepted' }, string>({
      query: (userId) => ({ url: '/contacts/requests', method: 'POST', body: { userId } }),
      transformResponse: unwrap<{ status: 'pending' | 'accepted' }>,
      invalidatesTags: CONTACT_CHANGES,
    }),
    acceptContactRequest: build.mutation<void, string>({
      query: (requestId) => ({ url: `/contacts/requests/${encodeURIComponent(requestId)}/accept`, method: 'POST' }),
      invalidatesTags: CONTACT_CHANGES,
    }),
    removeContactRequest: build.mutation<void, string>({
      query: (requestId) => ({ url: `/contacts/requests/${encodeURIComponent(requestId)}`, method: 'DELETE' }),
      invalidatesTags: CONTACT_CHANGES,
    }),
  }),
});

export const {
  useContactsQuery,
  useContactRequestsQuery,
  useSendContactRequestMutation,
  useAcceptContactRequestMutation,
  useRemoveContactRequestMutation,
} = contactsApi;
