# Creating a new project from this skeleton

This repository is a reusable Multi-User Map skeleton. Duplicate it to spin up a new project without rebuilding auth, realtime presence, or the map from scratch.

## 1. Duplicate the skeleton

```bash
# Option A: clone this repo
git clone <this-repo-url> my-new-project
cd my-new-project
rm -rf .git
git init

# Option B: copy the folder
cp -r /path/to/Multi-User-Map my-new-project
cd my-new-project
rm -rf .git .kilo
git init
```

## 2. Install dependencies

```bash
cd client && npm install
cd ../server && npm install
```

## 3. Configure environment variables

**Client** — copy and edit:
```bash
cd client
cp .env.example .env
```

**Server** — copy and edit:
```bash
cd server
cp .env.example .env
```

Edit both `.env` files:
- `REACT_APP_MAPBOX_TOKEN` / `REACT_APP_SERVER_URL` — your Mapbox public token and API URL
- `REACT_APP_APP_NAME` / `REACT_APP_APP_NAME_SHORT` — your project's brand name
- `REACT_APP_PRIMARY_COLOR` / `REACT_APP_SECONDARY_COLOR` — your brand colors
- `DATABASE_URL` — your Postgres connection string
- `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` — generate long random strings
- `CLIENT_ORIGINS` — your frontend origin(s)
- `SMTP_*` / `MAIL_FROM` — email provider for verify/reset (optional in dev)

## 4. Set up the database

```bash
cd server
npx prisma generate
npx prisma migrate deploy
```

This requires Postgres running. With Docker:
```bash
cd /path/to/my-new-project
docker compose up -d db
```

## 5. Run the apps

Terminal 1 — server:
```bash
cd server
npm run dev        # http://localhost:4000
```

Terminal 2 — client:
```bash
cd client
npm run dev        # http://localhost:3000
```

Open http://localhost:3000, sign up, verify your email, then open a second browser/incognito window with a different account to see live multi-user presence.

## 6. What you can customize without touching code

| What | Where |
|------|-------|
| App name | `REACT_APP_APP_NAME` |
| Brand colors | `REACT_APP_PRIMARY_COLOR`, `REACT_APP_SECONDARY_COLOR` |
| Auth storage key | `REACT_APP_AUTH_STORAGE_KEY` |
| Server port | `PORT` |
| Max concurrent users | `MAX_USERS` |
| CORS origins | `CLIENT_ORIGINS` |
| Cookie SameSite / Secure | `COOKIE_SAMESITE`, `COOKIE_SECURE` |
| Email sender | `MAIL_FROM` |

## 7. What to change in code for a new project

- **Branding colors in Tailwind** — the client uses hardcoded `indigo`/`fuchsia` gradients in several components. Edit `client/src/components/*.tsx` and `client/src/App.tsx` to match your palette, or derive from `REACT_APP_PRIMARY_COLOR` via inline styles.
- **Map style** — `client/src/components/MapCanvas.tsx` uses `mapbox://styles/mapbox/streets-v12`. Change to your own Mapbox style URL.
- **Marker icons** — `client/src/components/UserMarkerIcon.tsx` maps icon names to lucide icons. Add/remove icons there.
- **Database schema** — `server/prisma/schema.prisma`. Add tables/columns for your domain, then run `npx prisma migrate dev --name <change>`.

## 8. Commands available

Client:
- `npm run dev` — start dev server (:3000)
- `npm run build` — production build to `dist/`
- `npm run preview` — serve the production build
- `npm run typecheck` — TypeScript check
- `npm test` — Vitest unit tests

Server:
- `npm run dev` — start dev server (:4000)
- `npm run build` — compile TypeScript to `dist/`
- `npm run start` — run compiled server
- `npm run typecheck` — TypeScript check
- `npm test` — Vitest unit + integration tests
- `npm run prisma:generate` — generate Prisma client
- `npm run db:migrate` — create and apply a migration

## 9. What's included in the skeleton

- **Auth**: signup, signin, email verification, password reset/resend, refresh-token rotation, signout, `me`
- **Realtime**: Socket.IO presence with heartbeat, stale sweep, max-users cap, reconnection
- **Map**: Mapbox canvas (with OSM fallback), geolocation, click-to-drop (toggle), follow-self marker
- **UI**: responsive overlay, users panel, locate-me button, coordinate bar, movement badge, auth screens
- **Tests**: Vitest unit tests (client stores + server validators) and integration tests (server auth flow + realtime presence)
- **CI**: GitHub Actions workflow running typecheck, tests, and build for both packages

## 10. What to remove before shipping

- Delete `client/howtorun the app.txt` (project-specific run notes)
- Delete `.kilo/` (Kilo agent config — project-specific)
- Replace the Mapbox token in `client/.env.example` with a placeholder
- Rotate any JWT secrets that were committed
- Add your own privacy policy / terms (location data is sensitive)