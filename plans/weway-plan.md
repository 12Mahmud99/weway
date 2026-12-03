# weway — Implementation Plan

A mobile-first (iOS + Android + Web from one codebase) real-time map app: a friends
graph, consent-based live location sharing, and 1:1 + ad-hoc group voice.

Built by extending the existing `Multi-User-Map` skeleton. The **existing web client
(`client/`) is kept intact** and the **Expo (React Native) app is added as a separate
folder (`mobile/`)**. The server is reused and extended. For now we target **local /
self-hosted infra for testing**; production infra (managed LiveKit/TURN, push
credentials, hardened deployment) is a later phase.

---

## 1. Locked decisions (from discovery)

| Area | Decision |
|---|---|
| Client | **Expo / React Native** in a new `mobile/` folder, one codebase → iOS, Android, Web. Existing `client/` web app kept as-is. |
| Map | Mapbox via a `MapView` platform abstraction: `@rnmapbox/maps` (native) + `react-map-gl`/`mapbox-gl` (web). |
| Voice | **1:1 + group (ad-hoc)**, audio. Media via **LiveKit** (SFU + TURN); signaling/membership via Socket.IO. |
| Location consent | **Global opt-in toggle** per user (`shareLocation`, default `false`). When on, all accepted friends see you live. |
| Identity | Unique **@username** (chosen at signup) + email. Add friends by username or email. |
| Groups | **Ad-hoc** multi-friend calls; no persistent group entities. |
| Location history | **Live only**, in-memory presence. No DB location history. |
| Auth for native | Dual-mode refresh: httpOnly cookie on web; refresh token in response body stored in `expo-secure-store` on native. |

---

## 2. Target architecture

```
weway/
├── client/                 # EXISTING Vite/React web client — kept intact (unchanged)
├── mobile/                 # NEW Expo (React Native) — iOS/Android/Web, single codebase
│   ├── app/                # expo-router screens (auth, map, friends, call)
│   ├── src/
│   │   ├── components/map/ # MapView.native.tsx / MapView.web.tsx + shared props
│   │   ├── services/       # api.ts, realtime.ts (Socket.IO), livekit.ts
│   │   ├── store/          # zustand: authStore, mapStore, friendsStore, callStore
│   │   ├── hooks/          # useGeolocation, usePushNotifications
│   │   └── types.ts
│   └── app.json            # + plugins: @rnmapbox/maps, livekit, secure-store
├── server/                 # Express + Prisma + Socket.IO (extended, shared by both clients)
│   ├── prisma/schema.prisma
│   └── src/
│       ├── routes/         # auth, friends, calls
│       ├── realtime/       # presence (friend-filtered) + call signaling
│       └── services/       # auth, friends, calls (LiveKit token)
├── docker-compose.yml      # + LiveKit server (+ Redis) for local dev/testing
└── plans/weway-plan.md
```

**Note:** the existing `client/` web app keeps working against the extended server. The new
`mobile/` Expo app is the mobile-first client and also builds for web. Shared server changes
(friends, filtered presence, calls) benefit both clients.

**Presence model change (core):** today `broadcast()` sends every located user to every
socket. New behavior: for each connected socket, emit only users who are (a) accepted
friends of the viewer AND (b) have `shareLocation = true`. Presence stays in memory;
friendship/consent is resolved via a per-user cached set of accepted-friend IDs.

---

## 3. Data model (Prisma)

Extend `User`:
- `username String @unique` (normalized lowercase; validate format in zod)
- `shareLocation Boolean @default(false)`

New models:
- `FriendRequest` — `id, fromId, toId, status(pending|accepted|declined), createdAt, updatedAt`;
  unique on `(fromId,toId)`.
- `Friendship` — `id, userAId, userBId` (canonical order `userAId < userBId`), unique pair,
  `createdAt`. Created on accept; deleted on unfriend.
- `Block` — `id, blockerId, blockedId`, unique pair. Blocks: no requests, no presence, no calls.
- `Call` (optional, for logging/quality) — `id, roomName, startedBy, participantIds[], startedAt, endedAt`.
  v1 can skip persistence and keep calls ephemeral; include model commented/optional.

Migration: `npx prisma migrate dev --name weway_social` (username backfill for existing rows
needed — provide a default or require reset since dev DB is disposable).

---

## 4. Server work (ordered)

1. **Schema + migration** (§3). Regenerate client.
2. **Auth: username** — add `username` to `signupSchema`, `signinSchema` (signin by email OR
   username), service, and `me`/signin responses. Generate a unique username suggestion at
   signup if omitted; enforce uniqueness with a friendly 409.
3. **Dual-mode refresh** — in `auth.controller`: if request has header `X-Client-Platform: mobile`
   (or `?client=mobile`), return `{ accessToken, refreshToken }` in body and skip cookie;
   `refresh`/`signout` accept refresh token from body for mobile, cookie for web. Keep web
   behavior unchanged.
4. **Friends routes** (`routes/friends.routes.ts`, all `requireAuth`):
   - `GET /api/friends` — accepted friends (id, username, name, color, shareLocation, isOnline).
   - `GET /api/users/search?q=` — by username/email prefix (exclude self, blocked).
     **Exact search spec:** exact `@username` match resolves first (canonical add path);
     exact email match also resolves; prefix matches (≥2 chars) are discovery suggestions
     only — Add requires an exact target. Never returns self, blocked (either direction),
     or existing friends (those show "Friends"/"Pending" state instead of Add).
   - `POST /api/friends/request` `{ username|email }` → creates pending FriendRequest (or 409).
   - `POST /api/friends/respond` `{ requestId, action: accept|decline }`.
   - `DELETE /api/friends/:id` — unfriend.
   - `POST /api/friends/block` `{ username|id }` and `DELETE /api/friends/block/:id`.
   - `GET /api/friends/requests` — incoming pending.
   - Validators in `validators/friends.ts` (zod), service in `services/friends.service.ts`.
5. **Presence filtering** (`realtime/index.ts`): maintain `friendCache: Map<userId, Set<friendId>>`
   refreshed on connect and on friend/consent changes (via an internal event or DB check on
   connect + periodic light refresh). `broadcast()` builds a personalized payload per socket.
   Emit `presence:update` to each socket with only visible friends + self.
6. **Call signaling + LiveKit tokens**:
   - `POST /api/calls/token` `{ roomName, participants[] }` — verify all participants are
     friends of caller (and not blocked); mint LiveKit access token (grant: join room,
     can publish/subscribe audio). Return `{ url, token }`.
   - Socket events: `call:invite {room, participants}`, `call:accept`, `call:reject`,
     `call:end`, `call:participants`. Server tracks active calls in memory to route invites
     to online friends and to clean up on disconnect.
   - New dep: `livekit-server-sdk`.
7. **Env** (`env.ts` + `.env.example`): `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`,
   `CLIENT_ORIGINS` incl. Expo web origin. Update `docker-compose.yml` with `livekit` +
   `redis` services and a TURN config (dev uses LiveKit's built-in TURN).
8. **Tests** (vitest, mirror existing style): friends request/accept/block flows; presence
   filtering (friend + consent matrix); LiveKit token grants only to friends; mobile refresh.

---

## 5. Client work (Expo, ordered)

1. **Scaffold Expo** in `mobile/` (new folder; `client/` untouched): `npx create-expo-app`,
   expo-router, TypeScript. Add deps: `@rnmapbox/maps`, `react-map-gl`+`mapbox-gl` (web), `socket.io-client`,
   `zustand`, `livekit-client` + `@livekit/components-react-native` + `@livekit/react-native`,
   `expo-secure-store`, `expo-location`, `expo-notifications`.
2. **Port shared logic** from `client/`: `types.ts`, `services/api.ts` (add friends/calls
   methods + mobile refresh header), `store/authStore` (SecureStore persistence), `store/mapStore`.
3. **Map abstraction** — `components/map/MapView.tsx` with `.native.tsx` (Mapbox RN) and
   `.web.tsx` (react-map-gl) sharing one props contract (users, self, focus, onMapClick,
   onGeolocate). Port markers/self-follow/locate-me/drop-pin behavior.
4. **Auth screens** — signup (name, username, email, password), signin (email-or-username),
   verify-email, reset-password. Reuse existing visual/flow patterns.
5. **Map home screen** — self marker + friend markers (only visible friends), global
   "Share my location" toggle (default off, persisted server-side), friends list drawer,
   locate-me, movement badge.
6. **Friends screen** — search (username/email), incoming requests inbox (accept/decline),
   friends list (online/location-sharing state), add/remove/block.
7. **Call UI** — incoming-call overlay (accept/decline), in-call screen (LiveKit audio,
   participant avatars, mute, hangup, add-participant for ad-hoc group), driven by `callStore`
   + Socket.IO events.
8. **Push notifications** (`expo-notifications`) — friend requests + incoming-call wakeups.
   (Can be Phase 2 if push credentials aren't ready; calls still work while app is foreground.)
9. **Tests** (vitest): authStore, friendsStore, callStore, presence filtering on client.

---

## 6. Infra / config

- `docker-compose.yml`: `db` (existing) + `livekit` + `redis` for local testing.
- `.env.example` (server): add LiveKit + client origins. `mobile/` app config: Mapbox
  token, server URL, LiveKit URL.
- Update root `README.md` / `CREATE_PROJECT.md` to describe weway, the `mobile/` Expo app
  run steps (`npx expo start`, `-w` for web), and that `client/` remains the legacy web app.
- **Production infra is a later phase** (managed LiveKit Cloud + TURN, real push
  credentials, hardened hosts). Current scope = local self-hosted, testable end to end.
- CI (`.github/workflows/ci.yml`): add a `mobile/` job (typecheck, test, `expo export` web
  build); keep existing client + server jobs.

---

## 7. Risks & mitigations

- **Map divergence native vs web** — isolate behind `MapView` props contract; keep logic in
  shared hooks/stores, only rendering differs.
- **Presence scaling** — per-socket filtered payloads are O(sockets × friends). Fine for
  friend-scale graphs; add a light in-memory friend cache + only recompute on change.
- **NAT/firewall for voice** — self-hosted LiveKit (with built-in TURN) covers local
  testing now; move to LiveKit Cloud/managed TURN for production.
- **Mobile refresh security** — store refresh token in SecureStore (native), never in AsyncStorage;
  keep httpOnly cookie for web.
- **Location privacy** — off by default, visible only to accepted friends, no history persisted.
  Add privacy policy before shipping.
- **Username backfill** on existing dev DB — reset dev DB or provide default usernames.

---

## 8. Validation

- Server: `npm run typecheck && npm test` (friends, presence-filter, calls, mobile-refresh).
- Client: `npm run typecheck && npm test`; `npx expo export` (web build) succeeds.
- Manual: two accounts → send/accept friend request; toggle share → friend appears/disappears
  on map; 1:1 call connects with audio; add a third friend → group audio; block → no presence/calls.
- `docker compose up -d` brings up db + LiveKit; server boots with new env.

---

## 9. Suggested phase order

1. Server social + auth (username, dual-mode refresh) + tests.
2. Presence friend/consent filtering + tests.
3. Expo scaffold + auth + map (native/web) + consent toggle.
4. Friends UI.
5. LiveKit server tokens + call signaling.
6. Call UI (1:1 then group).
7. Push notifications, docs, CI, polish.