# Architecture

weway is a mobile-first real-time map app. This document describes the system
design, components, and data flow.

## High-level

```
┌─────────────┐     HTTPS/REST        ┌──────────────────────────┐
│  mobile/    │ ◄──────────────────► │  server/ (Express)       │
│  Expo app   │                       │  routes → controllers →  │
│ iOS/And/Web │                       │  services → Prisma       │
└──────┬──────┘                       └───────────┬──────────────┘
       │ Socket.IO (presence, calls)               │
       ▼                                           ▼
┌─────────────┐                        ┌──────────────────────────┐
│  LiveKit    │ ◄──── WebRTC media ───► │  Postgres (Prisma)       │
│  SFU + TURN │                        └──────────────────────────┘
└─────────────┘
```

- **`client/`** (legacy) and **`mobile/`** are alternative frontends against the
  same backend. `mobile/` is the primary target.
- **`server/`** is the single source of truth for auth, the social graph,
  presence filtering, and call token issuance.
- **LiveKit** carries audio media; the server only mints access tokens and
  relays call membership/signaling over Socket.IO.

## Components

### mobile/ (Expo + React Native)
- `app/` — expo-router screens: `signin`, `signup`, `map`, `friends`, `call`.
- `src/services/` — `api.ts` (REST), `realtime.ts` (Socket.IO), config.
- `src/store/` — Zustand stores: `authStore` (SecureStore persistence),
  `mapStore`, `friendsStore`, `callStore`.
- `src/components/map/` — `MapView` platform abstraction:
  `MapView.web.tsx` (mapbox-gl) and `MapView.native.tsx` (@rnmapbox/maps).

### server/ (Express + Prisma + Socket.IO)
- `src/routes/` — `auth`, `users`, `friends`, `calls`.
- `src/controllers/` — request parsing/validation, response shaping.
- `src/services/` — `auth.service`, `social.service`, `calls.service`.
- `src/realtime/` — Socket.IO presence with per-socket friend/consent filtering.
- `src/prisma/` — schema and migrations.

### Data stores
- **Postgres** — users, refresh tokens, friendships, friend requests, blocks.
- **In-memory** — live presence (location, status) and call membership. No
  location history is persisted.

## Key data flows

### Presence (consent-filtered)
1. Client authenticates the Socket.IO handshake with an access token.
2. Server loads the user's accepted-friend IDs (cached, TTL 15s).
3. On each `location:update`, the server stores the user's position in memory.
4. On broadcast, each socket receives **only** friends who have
   `shareLocation = true` and a current location. Self, non-friends, and blocked
   users are never included.

### Friend request → friendship
1. `POST /api/friends/request` creates a pending `FriendRequest`.
2. `POST /api/friends/respond {accept}` creates a canonical `Friendship`.
3. Friend caches refresh within the TTL (or on next connect).

### Voice call
1. Caller collects participant IDs (must be accepted friends, not blocked).
2. `POST /api/calls/token` returns a LiveKit URL + access token.
3. Call membership/invites are signaled over Socket.IO.
4. Audio flows peer → LiveKit SFU → peers (WebRTC).

## Design principles

- **Stateless server, in-memory ephemeral state** for presence/calls.
- **Consent by default**: location sharing is opt-in and friend-scoped.
- **One backend, many clients**: web (legacy) and mobile share the API.
- **Platform abstraction** for maps to keep shared logic in stores/hooks.

## Risks

- Presence broadcast is O(sockets × friends); acceptable at friend scale.
- LiveKit TURN is required for restrictive networks (self-hosted dev, managed prod).
- Map native module requires a dev build (not Expo Go).