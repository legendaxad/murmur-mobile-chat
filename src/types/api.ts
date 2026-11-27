/**
 * Types for the existing backend API. Derived from backend/src/services/dto.ts and the services
 * (see docs/backend-api-audit.md). Keep in sync with the backend; do not add fields it doesn't send.
 */

export interface PublicUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  bio: string;
}

export type DmPolicy = 'everyone' | 'contacts';

export interface Me extends PublicUser {
  email: string;
  settings: { discoverable: boolean; dmPolicy: DmPolicy };
  createdAt: string;
}

export type Relationship = 'self' | 'none' | 'outgoing' | 'incoming' | 'contacts' | 'blocked';

export interface SearchUser extends PublicUser {
  relationship: Relationship;
}

export interface Profile extends PublicUser {
  relationship: Relationship;
  memberSince: string;
}

export interface Presence {
  userId: string;
  online: boolean;
  lastSeenAt: number | null;
}

export interface ContactRequest {
  id: string;
  user: PublicUser;
  direction: 'incoming' | 'outgoing';
  createdAt: string;
}

export type NotificationType = 'contact_request' | 'contact_accepted' | 'group_added';

export interface AppNotification {
  id: string;
  type: NotificationType;
  actor: PublicUser | null;
  data: { channelUrl?: string; channelName?: string; friendshipId?: string };
  readAt: string | null;
  createdAt: string;
}

export interface AuthSession {
  user: Me;
  accessToken: string;
}

export interface SendbirdSession {
  appId: string;
  userId: string;
  token: string;
  /** Epoch milliseconds. */
  expiresAt: number;
}

export interface ConversationRef {
  channelUrl: string;
}

export interface ApiFieldError {
  path: string;
  message: string;
}

/** Every error response: `{ error: { code, message, details? } }`. */
export interface ApiErrorBody {
  error: { code: number; message: string; details?: ApiFieldError[] };
}

/** Every successful response: `{ data }`. */
export interface ApiEnvelope<T> {
  data: T;
}

export interface LoginBody {
  /** Username or email. */
  identifier: string;
  password: string;
}

export interface RegisterBody {
  username: string;
  email: string;
  password: string;
  displayName: string;
}

export interface UpdateMeBody {
  displayName?: string;
  bio?: string;
  avatarUrl?: string;
  settings?: { discoverable?: boolean; dmPolicy?: DmPolicy };
}
