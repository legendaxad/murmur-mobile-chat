export const ApiTags = {
  Me: 'Me',
  Contacts: 'Contacts',
  Requests: 'Requests',
  Blocked: 'Blocked',
  Notifications: 'Notifications',
  Profile: 'Profile',
  Search: 'Search',
} as const;

export type ApiTag = (typeof ApiTags)[keyof typeof ApiTags];
export const API_TAG_TYPES = Object.values(ApiTags);
