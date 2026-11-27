import { ApiTags } from '@/services/api/apiTags';
import { baseApi, unwrap } from '@/services/api/baseApi';
import type { AppNotification } from '@/types/api';

/** In-app notifications stored by the backend (contact requests, accepted requests, group invites). */
export const notificationsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    notifications: build.query<AppNotification[], void>({
      query: () => ({ url: '/notifications', params: { limit: 50 } }),
      transformResponse: unwrap<AppNotification[]>,
      providesTags: [ApiTags.Notifications],
    }),
    unreadNotificationCount: build.query<number, void>({
      query: () => '/notifications/unread-count',
      transformResponse: (res: { data: { count: number } }) => res.data.count,
      providesTags: [ApiTags.Notifications],
    }),
    markNotificationRead: build.mutation<void, string>({
      query: (id) => ({ url: `/notifications/${encodeURIComponent(id)}/read`, method: 'PATCH' }),
      invalidatesTags: [ApiTags.Notifications],
    }),
    markAllNotificationsRead: build.mutation<void, void>({
      query: () => ({ url: '/notifications/read-all', method: 'POST' }),
      invalidatesTags: [ApiTags.Notifications],
    }),
  }),
});

export const {
  useNotificationsQuery,
  useUnreadNotificationCountQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
} = notificationsApi;

export const NOTIFICATIONS_POLL_MS = 30_000;
