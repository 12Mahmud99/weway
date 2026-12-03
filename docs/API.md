# API

Base URL: `http://localhost:4000`. All JSON. Auth via `Authorization: Bearer <accessToken>`
unless noted. Mobile clients send `X-Client-Platform: mobile` to receive the refresh
token in the response body instead of an httpOnly cookie.

## Auth — `/api/auth`

| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/signup` | `{ name, username, email, password }` | 201; sends verification email |
| POST | `/signin` | `{ identifier, password }` | `identifier` = email or username |
| POST | `/refresh` | cookie (web) or `{ refreshToken }` (mobile) | Rotates refresh token |
| POST | `/signout` | cookie (web) or `{ refreshToken }` (mobile) | 204 |
| GET | `/me` | — | Returns `{ user }` |
| POST | `/request-password-reset` | `{ email }` | Always 200 |
| POST | `/reset-password` | `{ token, password }` | |
| POST | `/resend-verification` | — | Auth required |
| POST | `/resend-verification-email` | `{ email }` | |
| GET | `/verify-email?token=` | — | |

Signin response (web): `{ accessToken, user }` + `Set-Cookie: refreshToken=...`.
Signin response (mobile): `{ accessToken, refreshToken, user }`.

## Users — `/api/users`

| Method | Path | Body/Query | Notes |
|---|---|---|---|
| GET | `/search?q=` | `q` (≥2 chars) | Matches username/email prefix; exact username first; excludes self/blocked |
| PATCH | `/me/location-sharing` | `{ shareLocation: boolean }` | 204 |

## Friends — `/api/friends`

| Method | Path | Body | Notes |
|---|---|---|---|
| GET | `/` | — | Accepted friends |
| GET | `/requests` | — | Incoming pending requests |
| POST | `/request` | `{ username }` or `{ email }` | 409 if already friends/pending |
| POST | `/respond` | `{ requestId, action: accept\|decline }` | |
| DELETE | `/:id` | — | Unfriend |
| POST | `/block` | `{ username }` or `{ id }` | Removes friendship/requests |
| DELETE | `/block/:id` | — | Unblock |

`FriendUser`: `{ id, name, username, color, icon, shareLocation, isOnline, status }`
where `status` ∈ `none | friends | incoming | outgoing | blocked`.

## Calls — `/api/calls`

| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/token` | `{ roomName, participants: string[] }` | Returns `{ url, token }` (LiveKit). Participants must be friends, not blocked. |

## Health

| Method | Path | Notes |
|---|---|---|
| GET | `/api/health` | `{ status: "ok" }` |

## Realtime (Socket.IO)

Handshake: `auth: { token }` (access token).

Client → server:
- `location:update` — `{ longitude, latitude, status, heading }`

Server → client:
- `presence:update` — `{ users: PublicPresence[] }` (friends sharing location only)
- `presence:error` — `{ message }`

`PublicPresence`: `{ id, name, username, color, icon, longitude, latitude, status, heading, updatedAt }`.

## Errors

Standard shape: `{ error: string }` (validation adds `details`). Status codes:
400 validation, 401 unauthenticated, 403 forbidden (e.g. verify email / blocked),
404 not found, 409 conflict, 429 rate limited.