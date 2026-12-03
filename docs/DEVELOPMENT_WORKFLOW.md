# Development Workflow

## Prerequisites
- **Node 22+** (Expo SDK 58 requires it). Use nvm:
  ```bash
  source ~/.nvm/nvm.sh && nvm use 24
  ```
- **Docker** (Postgres + LiveKit).
- A **Mapbox public token** (`pk.*`).
- For the mobile map on a device: an Expo **development build** (Expo Go can't load
  Mapbox native code).

## One-time setup

```bash
# Infra
sudo docker compose up -d db livekit

# Server
cd server && npm install
cp .env.example .env        # set JWT secrets (32+ chars), LiveKit keys
npx prisma generate && npx prisma migrate deploy

# Mobile
cd ../mobile && npm install
cp .env.example .env        # EXPO_PUBLIC_MAPBOX_TOKEN, EXPO_PUBLIC_SERVER_URL
```

## Run (two terminals)

```bash
# Terminal 1 — server (:4000)
cd server && npm run dev

# Terminal 2 — mobile (Expo)
cd mobile && npx expo start
# press w for web, or scan the QR in Expo Go
```

When testing from the phone, set `EXPO_PUBLIC_SERVER_URL` to the laptop's LAN IP
(e.g. `http://192.168.0.197:4000`) and keep both devices on the same Wi-Fi.

## Common commands

| Task | Command |
|---|---|
| Server typecheck | `cd server && npm run typecheck` |
| Server tests | `cd server && npm test` |
| New migration | `cd server && npx prisma migrate dev --name <change>` |
| Mobile typecheck | `cd mobile && npx tsc --noEmit` |
| Mobile tests | `cd mobile && npm test` |
| Web bundle check | `cd mobile && npx expo export --platform web` |
| Stop infra | `sudo docker compose down` |

## Conventions
- Follow `AGENTS.md` and the docs in `docs/`.
- Keep changes minimal and focused; run tests + typecheck before finishing.
- Never commit `.env` or secrets.

## Day-to-day
1. `git pull` → `nvm use 24`.
2. `sudo docker compose up -d db livekit`.
3. Start server + Expo.
4. Implement in small increments; test as you go.
5. Run typecheck + tests; review; commit.