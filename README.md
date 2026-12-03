# weway

A mobile-first, real-time map app for friends: see where your friends are
(with their consent), send friend requests, and start 1:1 or group voice calls.

One product, three parts:

- **`mobile/`** — Expo (React Native) client for iOS, Android, and Web from a single codebase.
- **`server/`** — shared Express + Prisma + Socket.IO backend (auth, friends, presence, calls).
- **`client/`** — legacy Vite web client, kept working.

## Features

- **Auth** — signup with a unique `@username`, signin by email or username,
  email verification, password reset, refresh-token rotation.
- **Friends** — search by `@username` or email, send/accept/decline requests,
  block/unblock, unfriend.
- **Consent-based presence** — a global "Share my location" toggle (off by default);
  only accepted friends see you live, and only while sharing is on. No location history.
- **Voice calls** — 1:1 and ad-hoc group audio via LiveKit (SFU + TURN);
  signaling and membership over Socket.IO.
- **Maps** — Mapbox on native (`@rnmapbox/maps`) and web (`mapbox-gl`).

## Repository layout

```
weway/
├── AGENTS.md              # engineering standards for agents
├── docs/                  # architecture, API, database, testing, security, workflow, decisions
├── .kilo/agents/          # specialized subagents
├── client/                # legacy Vite web client
├── mobile/                # Expo (React Native) app — iOS/Android/Web
├── server/                # Express + Prisma + Socket.IO backend
├── Multi-User-Map/        # original skeleton (source of client/ + server/)
└── plans/                 # implementation + testing roadmaps
```

## Quick start

See `docs/DEVELOPMENT_WORKFLOW.md` for the full setup. Short version:

```bash
# 1. Infra (Postgres + LiveKit)
sudo docker compose up -d db livekit

# 2. Server
cd server && npm install
cp .env.example .env      # set JWT secrets, LiveKit keys
npx prisma generate && npx prisma migrate deploy
npm run dev               # http://localhost:4000

# 3. Mobile (Expo) — use Node 22+
cd ../mobile && npm install
cp .env.example .env      # set EXPO_PUBLIC_MAPBOX_TOKEN, server URL
npx expo start            # press w for web, or scan QR in Expo Go
```

## Documentation

- `docs/ARCHITECTURE.md` — system design and data flow
- `docs/DATABASE.md` — Prisma schema and relationships
- `docs/API.md` — REST + realtime API reference
- `docs/TESTING.md` — how to run and extend tests
- `docs/SECURITY.md` — auth, secrets, and location-privacy model
- `docs/DEVELOPMENT_WORKFLOW.md` — local setup and day-to-day workflow
- `docs/DECISIONS.md` — architecture decision records

## License

MIT