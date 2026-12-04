# weway — Project Checklist

Status legend: `[x]` done · `[ ]` pending · `[~]` partial / needs work.
Last updated: 2026-12-04.

## 1. Foundations & tooling
- [x] Single git repo at `~/weway` (nested `.git` removed)
- [x] Node 22+ available (nvm; `nvm use 24`)
- [x] Docker running (Postgres `db` + LiveKit `livekit`)
- [x] Mapbox public token (`pk.*`) obtained
- [x] Root `AGENTS.md`, `README.md`, `docs/`, `.kilo/agents/`
- [x] `.env` files gitignored (no secrets committed)
- [x] CI (`.github/workflows/ci.yml`) updated for `mobile/` job

## 2. Backend — `server/`
### Data model
- [x] `User.username` (unique), `User.shareLocation` (default false)
- [x] `FriendRequest`, `Friendship`, `Block` models
- [x] Migration `weway_social` applied
- [x] Indexes on username, friendship pairs, requests, blocks
- [x] `User.pushToken` added
### Auth
- [x] Signup with `@username` (validation, uniqueness 409)
- [x] Signin by email **or** username
- [x] Email verification + password reset
- [x] Refresh-token rotation + reuse detection
- [x] Dual-mode refresh (cookie for web, body + `X-Client-Platform: mobile`)
- [x] `PublicUser` includes `username`, `shareLocation`
### Users
- [x] `GET /api/users/search` (exact username first, prefix suggestions, excludes self/blocked)
- [x] `PATCH /api/users/me/location-sharing`
- [x] `POST /api/users/me/push-token`
### Friends
- [x] `GET /api/friends`, `GET /api/friends/requests`
- [x] `POST /api/friends/request`, `POST /api/friends/respond`
- [x] `DELETE /api/friends/:id` (unfriend)
- [x] `POST /api/friends/block`, `DELETE /api/friends/block/:id`
### Calls
- [x] `POST /api/calls/token` (LiveKit, friend/block checks)
- [x] LiveKit env + `livekit-server-sdk`
### Realtime
- [x] Friend/consent-filtered presence broadcast
- [x] Friend cache (15s TTL) + share-location live updates
- [x] Stale-user sweep + max-users cap
### Quality
- [x] `npm run typecheck` clean
- [x] `npm test` (17 passing: auth, friends, presence, validators)
- [ ] Add tests for calls token authorization
- [ ] Add tests for `PATCH /location-sharing` + presence toggle

## 3. Mobile — `mobile/` (Expo)
### Scaffold
- [x] Expo SDK 58 + expo-router + TypeScript
- [x] `app.config.ts` env (server URL, LiveKit URL, Mapbox token)
- [x] `.env.example`
- [x] Typecheck clean + web export builds
- [x] EAS dev build profile (`eas.json`) + Mapbox native config
### Screens
- [x] `signin` (email or @username)
- [x] `signup` (name, username, email, password)
- [x] `map` (self + friends, share toggle, logout, friends link)
- [x] `friends` (search, requests, list, add/accept/decline)
- [x] `call` skeleton (incoming/outgoing/in-call, mute, hangup)
### State & services
- [x] `authStore` (SecureStore), `mapStore`, `friendsStore`, `callStore`
- [x] `api.ts` (auth/friends/calls, mobile header), `realtime.ts`
- [x] Map abstraction (`MapView.web` mapbox-gl / `MapView.native` rnmapbox)
- [x] Background location (`expo-location` + `expo-task-manager`)
- [x] Push notifications (`expo-notifications` + token registration)
- [x] Geolocation hook (`useGeolocation`) with foreground/background
### Quality
- [x] 19 unit tests (authStore, friendsStore, mapStore, callStore)
- [x] Typecheck clean + web export builds
### Not yet done
- [ ] Wire LiveKit client (`livekit-client` + `@livekit/components-react-native`)
- [ ] Real call signaling (Socket.IO invite/accept/end) in `callStore`
- [ ] Mapbox **dev build** (EAS or local) — Expo Go can't load Mapbox
- [ ] Marker rendering completion on web (GeoJSON source sync)

## 4. Legacy web — `client/`
- [x] Kept intact and working against extended server
- [x] Verify sign-in works with new `identifier` signin
- [ ] Update to send `X-Client-Platform` if cookie flow changes needed

## 5. Infrastructure
- [x] `docker-compose.yml`: `db` + `livekit`
- [x] Server `.env.example` documents LiveKit
- [ ] Production infra plan (managed LiveKit Cloud + TURN, push creds)
- [ ] HTTPS / reverse proxy for prod

## 6. Security & privacy
- [x] argon2 passwords, JWT access + rotating refresh
- [x] httpOnly cookie (web) / SecureStore (native)
- [x] zod validation on body/query/socket
- [x] helmet + CORS + rate limiting
- [x] Consent-based, friend-scoped, no-history location
- [x] Block enforcement (requests, presence, calls)
- [ ] Privacy policy / terms (location data)
- [x] Security review pass (security-reviewer agent) — **5 High, 7 Medium, 4 Low findings**
### Security findings to address
- [ ] **H1**: Remove spoofable `X-Client-Platform` header for auth decisions; use cookie-only refresh
- [ ] **H2**: Enforce blocks in Socket.IO presence; invalidate friend/block cache on changes
- [ ] **H3**: Reject `location:update` when `shareLocation=false`
- [ ] **H4**: Add per-identifier signin lockout/brute-force protection
- [ ] **H5**: Remove hardcoded secret defaults; fail fast on placeholders in production
- [ ] **M1**: Restrict CORS origins with credentials in all environments
- [ ] **M2**: Enforce `secure: true` + `SameSite: strict` for refresh cookies
- [ ] **M3**: Search by username only (no email prefix enumeration)
- [ ] **M4**: Rate-limit Socket.IO connections and `location:update` events
- [ ] **M5**: Gate background location publishing on `shareLocation`
- [ ] **M6**: Exclude `expo-dev-client` from production builds
- [ ] **M7**: Remove `X-Client-Platform` header reliance
- [ ] **L1-L4**: Revocable access tokens, redacted dev-mail logs, consent audit log, unfriend 404

## 7. Testing & QA
- [x] Server unit + integration tests (17 passing)
- [x] Mobile unit tests (19 passing)
- [ ] End-to-end run through `plans/weway-testing-roadmap.md`
- [ ] Cross-network (cellular vs Wi-Fi) TURN validation
- [ ] Group (3-way) call validation

## 8. Documentation
- [x] `docs/ARCHITECTURE.md`, `DATABASE.md`, `API.md`, `TESTING.md`
- [x] `docs/SECURITY.md`, `DEVELOPMENT_WORKFLOW.md`, `DECISIONS.md`
- [x] `docs/CHECKLIST.md`
- [x] `plans/weway-plan.md`, `plans/weway-testing-roadmap.md`
- [ ] Update docs as call UI + push land

## 9. Release
- [ ] App Store / Play Store builds (EAS)
- [ ] Versioning + changelog
- [ ] Rotate any secrets, final `npm audit`
- [ ] Remove skeleton-only notes (`client/howtorun the app.txt`, `Multi-User-Map/`)