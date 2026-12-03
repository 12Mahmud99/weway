# Multi-User Map — reusable skeleton

A production-quality foundation for real-time shared-map apps. Clone this repo, swap in your own API keys and branding, and start building — no need to rebuild auth, realtime presence, or the map from scratch each time.

## What's included

- **Auth:** signup, signin, email verification, password reset/resend, refresh-token rotation, signout, `me`
- **Realtime:** Socket.IO presence with heartbeat, stale-user sweep, max-users cap, reconnection
- **Map:** Mapbox canvas (with OpenStreetMap fallback), geolocation, click-to-drop (toggle), follow-self marker
- **UI:** responsive overlay, users panel, locate-me button, coordinate bar, movement badge, auth screens
- **Tests:** Vitest unit + integration tests for both client and server
- **CI:** GitHub Actions workflow (typecheck, tests, build) with a Postgres service

## Quick start for a new project

```bash
# 1. Clone and reset git history (start your own project)
git clone <this-repo-url> my-new-app
cd my-new-app
rm -rf .git .kilo
git init

# 2. Install dependencies (both packages)
cd client && npm install
cd ../server && npm install

# 3. Configure environment variables
cd client  && cp .env.example .env
cd server  && cp .env.example .env

# 4. Edit both .env files — see "Required values" below

# 5. Start Postgres and migrate the database
cd /path/to/my-new-app
docker compose up -d db
cd server
npx prisma generate
npx prisma migrate deploy

# 6. Run both apps
# Terminal 1:
cd server && npm run dev      # http://localhost:4000
# Terminal 2:
cd client && npm run dev      # http://localhost:3000

# Open http://localhost:3000
```

## Required environment values

### Client (`client/.env`)
Copy `.env.example` → `.env` and fill in:

| Variable | Purpose | Example |
|---|---|---|
| `REACT_APP_MAPBOX_TOKEN` | Mapbox public token (starts with `pk.*`) | `pk.eyJ1Ijo...` |
| `REACT_APP_SERVER_URL` | Backend API URL | `http://localhost:4000` |
| `REACT_APP_APP_NAME` | App name shown in UI | `My Map App` |
| `REACT_APP_APP_NAME_SHORT` | Short app name | `Map` |
| `REACT_APP_PRIMARY_COLOR` | Brand color (hex) | `#6366f1` |
| `REACT_APP_SECONDARY_COLOR` | Accent color (hex) | `#f472b6` |
| `REACT_APP_AUTH_STORAGE_KEY` | localStorage key (change per project) | `myapp-auth` |

### Server (`server/.env`)
Copy `.env.example` → `.env` and fill in:

| Variable | Purpose | Example |
|---|---|---|
| `DATABASE_URL` | Postgres connection string | `postgresql://postgres:postgres@localhost:5432/mydb` |
| `JWT_ACCESS_SECRET` | **Generate a new random string** (32+ chars) | `long-random-access-secret` |
| `JWT_REFRESH_SECRET` | **Generate a new random string** (32+ chars) | `long-random-refresh-secret` |
| `CLIENT_ORIGINS` | Allowed frontend origins (comma-separated) | `http://localhost:3000` |
| `SMTP_HOST/PORT/USER/PASS` | Email provider (optional in dev) | leave blank to print to console |

**Important:** Generate fresh `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` for every new project. Never reuse the placeholder values. Never commit `.env` — it is gitignored.

## Available commands

**Client (`client/`)**
| Command | Purpose |
|---|---|
| `npm run dev` | Start dev server (:3000) |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the production build |
| `npm run typecheck` | TypeScript check |
| `npm test` | Vitest unit tests |

**Server (`server/`)**
| Command | Purpose |
|---|---|
| `npm run dev` | Start dev server (:4000) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm run start` | Run compiled server |
| `npm run typecheck` | TypeScript check |
| `npm test` | Vitest unit + integration tests |
| `npm run prisma:generate` | Generate Prisma client |
| `npm run db:migrate` | Create and apply a migration |

## Customizing for your project

Edit these in code (not just `.env`):

- **Map style:** `client/src/components/MapCanvas.tsx` — change `mapStyle`
- **Marker icons:** `client/src/components/UserMarkerIcon.tsx` — add/remove lucide icons
- **Brand colors:** set `REACT_APP_PRIMARY_COLOR` / `REACT_APP_SECONDARY_COLOR` in `.env`
- **Database schema:** `server/prisma/schema.prisma` — add tables, then `npx prisma migrate dev --name <change>`
- **Auth storage key:** `REACT_APP_AUTH_STORAGE_KEY` (avoids collisions if running multiple projects on one domain)

## What to remove before shipping

- Delete `client/howtorun the app.txt` (project-specific run notes)
- Delete `.kilo/` (Kilo agent config — not part of your app)
- Add your own privacy policy and terms (location data is sensitive)
- Rotate any secrets that may have been exposed

## Repository structure

```
Multi-User-Map/
├── client/              # Vite + React + TS frontend
│   ├── src/
│   │   ├── config.ts          # env-driven branding & API config
│   │   ├── services/          # API client, realtime (Socket.IO)
│   │   ├── store/             # Zustand stores (auth, map)
│   │   ├── components/        # UI components
│   │   └── hooks/             # geolocation
│   ├── .env.example           # copy to .env
│   └── package.json
├── server/              # Express + TS + Prisma backend
│   ├── src/
│   │   ├── env.ts             # zod-validated env
│   │   ├── controllers/       # auth controllers
│   │   ├── services/          # auth & realtime logic
│   │   ├── routes/            # auth routes
│   │   ├── middleware/        # auth, error handling
│   │   └── realtime/          # Socket.IO server
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── .env.example           # copy to .env
│   └── package.json
├── docker-compose.yml         # Postgres for local dev
├── CREATE_PROJECT.md          # detailed duplication guide
└── README.md                  # this file
```

## License

MIT — use this skeleton freely for your own projects.