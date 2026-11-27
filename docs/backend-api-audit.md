# Backend API Audit (for the mobile client)

Source inspected (read-only): `~/Desktop/IT/Projects/sendbird/backend/src` (Express 4 + TypeScript, Mongoose 8, Zod 4)
and `~/Desktop/IT/Projects/sendbird/frontend/src` (React 19 web client). Audit date: 2026-11-25.
No backend file was modified.

Legend: **CONFIRMED** = read in source code. **NOT VERIFIED AT RUNTIME** = the backend was not running during the audit
(see "Blocking configuration issue"), so no live request was made. **MISSING** = not implemented in the backend.

---

## 1. Blocking configuration issue (backend `.env`)

`backend/.env` defines `JWT_SECRET` twice. The second definition is empty, and dotenv 16 keeps the **last** value,
so the effective `JWT_SECRET` has length 0. `config/env.ts` requires at least 16 characters and calls `process.exit(1)`.
**The backend cannot start until the duplicated, empty lines are removed from `backend/.env`.**
(The non-empty value is 27 characters; the backend also warns below 32.) This is configuration, not code, and it is
the owner's file, so the mobile project does not change it.

Also: the legacy `POST /auth/login { name, nickname }` endpoint **no longer exists**. `GET /auth/me` exists and works
(it is `GET`, not `POST`).

## 2. Global conventions (CONFIRMED)

| Item | Value |
|---|---|
| Base path | `/api` (all routes), port `PORT` (default 7722) |
| Success envelope | `{ "data": T }` |
| Error envelope | `{ "error": { "code": <http status>, "message": string, "details"?: [{ "path": string, "message": string }] } }` |
| Validation errors | 400, `message: "Validation failed"`, `details` = Zod issues by field path |
| Duplicate username/email | 409 `"Username or email is already in use"` |
| Auth header | `Authorization: Bearer <accessToken>` |
| CSRF header | `X-Requested-With: fetch`, **required** on `/auth/refresh` and `/auth/logout` (403 otherwise) |
| Rate limits | 300 req/min per IP on `/api`; 20 per 15 min on `/auth/login` and `/auth/register` (429) |
| CORS | allowlist from `CLIENT_ORIGIN`; requests with **no `Origin` header are allowed** (native apps send none) |
| Body limit | JSON, 100 kB |
| IDs | MongoDB ObjectId, 24 hex characters |

## 3. Authentication model (CONFIRMED)

- **Access token**: HS256 JWT, `sub` = user id, issuer `sendbird-social`, audience `sendbird-social-web`,
  TTL `ACCESS_TOKEN_TTL` (default 15m). Returned in the JSON body.
- **Refresh token**: 48 random bytes (base64url), stored hashed (SHA-256), TTL `REFRESH_TOKEN_TTL_DAYS` (default 30),
  **rotated on every refresh**, reuse detection revokes the whole family (20 s grace window for races).
- **The refresh token is only delivered as an httpOnly cookie** `sb_rt`, `Path=/api/auth`, `SameSite=Lax`,
  `Secure` in production. It is **never in the JSON body**, and `/auth/refresh` reads it **only from the cookie**.
- Expired access token → 401 `"Your session has expired. Please log in again."`; missing/invalid → 401
  `"You are not authenticated. Please log in."`. Both are plain 401s, so the client cannot rely on the message.
- Blocked account → 403 `"This account has been blocked"` on login and refresh.

### Mobile consequence

React Native has no browser cookie semantics the app can reason about. The mobile client:

1. Reads `sb_rt` from the `Set-Cookie` response header of login/register/refresh (React Native's networking layer
   exposes `Set-Cookie` to JS; httpOnly is a browser-only restriction).
2. Stores it in **Expo SecureStore** (Keychain / Android Keystore-backed).
3. Sends it back as an explicit `Cookie: sb_rt=<token>` header to `/auth/refresh` and `/auth/logout`, with
   `credentials: "omit"` so the platform cookie jar is not used as a second, unmanaged copy.
4. Keeps the access token in memory (Redux) only.

**Risk:** this depends on `Set-Cookie` being readable from JS. It is on React Native's iOS (NSURLSession) and Android
(OkHttp) networking stacks, but it must be confirmed on a device build. If it is not readable, sessions still work but
last only until the access token expires (15 min) and are not restored after a restart.
**Recommended backend change (not made):** for non-browser clients, also return `refreshToken` in the body of
login/register/refresh and accept `{ refreshToken }` in the body of `/auth/refresh` and `/auth/logout`
(e.g. when an `X-Client: mobile` header is present). This removes the header-parsing dependency.

## 4. Endpoints (CONFIRMED in source, NOT VERIFIED AT RUNTIME)

Types referenced below are in section 5.

### Auth — `/api/auth`

| Method & path | Auth | Request | Success |
|---|---|---|---|
| `POST /auth/register` | none, rate-limited | `{ username, email, password, displayName }` | 201 `{ data: AuthSession }` + `Set-Cookie: sb_rt` |
| `POST /auth/login` | none, rate-limited | `{ identifier, password }` (`identifier` = username or email; contains `@` → email) | 200 `{ data: AuthSession }` + `Set-Cookie: sb_rt` |
| `POST /auth/refresh` | `sb_rt` cookie + `X-Requested-With: fetch` | none | 200 `{ data: AuthSession }` + rotated `Set-Cookie: sb_rt`; on failure 401 and cookie cleared |
| `POST /auth/logout` | `X-Requested-With: fetch` (cookie optional) | none | 204; revokes the refresh token if sent |
| `GET /auth/me` | Bearer | — | 200 `{ data: Me }` |

Validation rules (Zod):
- `username`: trimmed, lowercased, 3–30 chars, `^[a-z0-9_.]+$`
- `email`: valid email, lowercased
- `password`: 8–128 chars, at least one letter and one digit
- `displayName`: 1–50 chars
- login `identifier`: 1–254 chars (lowercased); `password` 1–128

Registration also creates the Sendbird user (`user_id` = Mongo `_id`, nickname = displayName). If that fails, the
Mongo user is rolled back and the response is **502** `"The chat service is temporarily unavailable"`.

### Sendbird — `/api/sendbird`

| Method & path | Auth | Success |
|---|---|---|
| `GET /sendbird/session-token` | Bearer | 200 `{ data: SendbirdSession }`, `Cache-Control: no-store` |

### Users — `/api/users` (all Bearer)

| Method & path | Request | Success |
|---|---|---|
| `GET /users/search?q=` | `q` 1–50 chars; leading `@` stripped; prefix match on username or displayName | `{ data: SearchUser[] }` (max 20; excludes self, blocked either way, non-discoverable, inactive) |
| `GET /users/presence?ids=a,b` | 1–100 ObjectIds, comma-separated | `{ data: Presence[] }` (from Sendbird) |
| `PATCH /users/me` | at least one of `displayName`, `bio` (≤160), `avatarUrl` (`https://` or `""`), `settings.{discoverable, dmPolicy}` | `{ data: Me }`; nickname/avatar mirrored to Sendbird first |
| `GET /users/:id` | — | `{ data: Profile }`; 404 if the target blocked the viewer |

### Contacts — `/api/contacts` (all Bearer)

| Method & path | Request | Success |
|---|---|---|
| `GET /contacts` | — | `{ data: PublicUser[] }` (accepted, sorted by displayName) |
| `GET /contacts/requests` | — | `{ data: ContactRequest[] }` (pending, both directions) |
| `POST /contacts/requests` | `{ userId }` | 201 `{ data: { status: "pending" } }`, or 200 `{ status: "accepted" }` when it accepts an incoming request |
| `POST /contacts/requests/:id/accept` | — | 204 (recipient only) |
| `DELETE /contacts/requests/:id` | — | 204 (decline or cancel) |
| `GET /contacts/blocked` | — | `{ data: PublicUser[] }` |
| `POST /contacts/:userId/block` | — | 204 (also removes friendship, mirrors to Sendbird block) |
| `DELETE /contacts/:userId/block` | — | 204 |
| `DELETE /contacts/:userId` | — | 204 |

### Conversations — `/api/conversations` (all Bearer)

| Method & path | Request | Success / rules |
|---|---|---|
| `POST /conversations/direct` | `{ userId }` | 201 `{ data: { channelUrl } }`; distinct 1:1 channel, `custom_type: "direct"`; 403 if blocked or target's `dmPolicy` is `contacts` and you are not contacts |
| `POST /conversations/groups` | `{ name (1–80), memberIds (1–99), coverUrl? }` | 201 `{ data: { channelUrl } }`; `custom_type: "group"`; members must be contacts; creator is operator |
| `POST /conversations/:channelUrl/members` | `{ userIds (1–50) }` | 204; group only, caller must be a member, invitees must be contacts |

### Notifications — `/api/notifications` (all Bearer)

| Method & path | Request | Success |
|---|---|---|
| `GET /notifications?limit=&before=` | `limit` 1–50 (default 30), `before` ISO datetime | `{ data: AppNotification[] }`, newest first |
| `GET /notifications/unread-count` | — | `{ data: { count: number } }` |
| `POST /notifications/read-all` | — | 204 |
| `PATCH /notifications/:id/read` | — | 204 |

### Health

`GET /api/health` → `{ data: { status: "ok" } }` (no auth).

## 5. Response types (derived from `services/dto.ts` and services)

```ts
interface PublicUser { id: string; username: string; displayName: string; avatarUrl: string; bio: string }
interface Me extends PublicUser { email: string; settings: { discoverable: boolean; dmPolicy: "everyone" | "contacts" }; createdAt: string }
type Relationship = "self" | "none" | "outgoing" | "incoming" | "contacts" | "blocked"
interface SearchUser extends PublicUser { relationship: Relationship }
interface Profile extends PublicUser { relationship: Relationship; memberSince: string }
interface Presence { userId: string; online: boolean; lastSeenAt: number | null }
interface ContactRequest { id: string; user: PublicUser; direction: "incoming" | "outgoing"; createdAt: string }
type NotificationType = "contact_request" | "contact_accepted" | "group_added"
interface AppNotification { id: string; type: NotificationType; actor: PublicUser | null;
  data: { channelUrl?: string; channelName?: string; friendshipId?: string }; readAt: string | null; createdAt: string }
interface AuthSession { user: Me; accessToken: string }
interface SendbirdSession { appId: string; userId: string; token: string; expiresAt: number /* epoch ms */ }
```

## 6. Sendbird integration findings (CONFIRMED)

- One Sendbird application; App ID from `SENDBIRD_APP_ID`. The master `Api-Token` is used **only** in
  `lib/sendbird/client.ts` on the server and never returned.
- **Sendbird user id = MongoDB `_id` string** (set at registration). The mobile app must connect with `user.id`.
- Clients authenticate with a **Sendbird session token** from `GET /api/sendbird/session-token`
  (Platform API `POST /users/:id/token`, TTL `SENDBIRD_SESSION_TTL_HOURS`, default 24 h). Clients should renew it via
  the SDK session handler (`onSessionTokenRequired`) by calling the same endpoint. The app JWT is never used with Sendbird.
- **No automatic channel joining.** Channels are created only by `POST /conversations/direct|groups`; membership
  changes go through `POST /conversations/:channelUrl/members`. Messages, files, reactions, receipts and typing go
  directly from the client to Sendbird.
- `custom_type` distinguishes `"direct"` and `"group"` channels.
- Blocks are mirrored to Sendbird.
- **Implication for UIKit:** UIKit's built-in "create channel" and "invite users" screens call the Sendbird client SDK
  directly and would bypass the backend's block, DM-policy and contacts-only rules. They also list all app users
  through the SDK. The mobile app therefore starts channels through the backend and opens the resulting
  `channelUrl` in UIKit, and does not use UIKit's create/invite flows. Whether client-side channel creation is
  disabled is a Sendbird dashboard setting that could not be checked from code.

## 7. Missing capabilities (MISSING — documented, not implemented)

| Capability | Status | Impact on mobile |
|---|---|---|
| Refresh token in body / non-cookie refresh | MISSING | Mobile relies on reading `Set-Cookie` (see §3). |
| Push token registration (APNs/FCM) | MISSING | No endpoint to register a device token with the app. Sendbird push could be registered client-side via the SDK once APNs/FCM credentials are configured in the Sendbird dashboard; app-level notifications (contacts, groups) have no push path at all. Mobile shows in-app notifications only (polling). |
| Avatar upload | MISSING | `avatarUrl` must already be an `https://` URL. No image upload endpoint. |
| Password change / reset, email verification | MISSING | Not offered in the app. |
| Account deletion | MISSING | `UserStatus.DELETED` exists but no endpoint. Apple App Store guideline 5.1.1(v) requires in-app account deletion for apps with account creation: **this blocks App Store submission.** |
| Logout of all devices | MISSING | `tokenService.revokeAllForUser` exists but is not routed. |
| Leaving a group / removing members | MISSING server-side | Leaving is possible via the Sendbird client SDK (`channel.leave()`) and does not bypass backend rules. |
| Pagination for search/contacts | MISSING | Search capped at 20 results. |

## 8. Mobile integration limitations

- `CLIENT_ORIGIN`/CORS does not affect native apps (no `Origin` header), but it does affect Expo **web**.
- The rate limiter is keyed by IP with `trust proxy: 1`; many phones behind one NAT share a 20-per-15-min login budget.
- In development the API is plain HTTP on the LAN (`http://<mac-ip>:7722`). Android blocks cleartext HTTP in release
  builds by default and iOS ATS blocks it unless exempted, so **development builds** need a cleartext exception and
  **production must use HTTPS** (the refresh cookie is also `Secure` in production).
- The access-token audience is `sendbird-social-web`; the mobile app shares it (no separate audience).
- Presence and notification counts require polling (no websocket from the backend).
