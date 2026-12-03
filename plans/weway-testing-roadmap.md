# weway — Local Testing Roadmap (laptop + phone only)

Goal: test every implemented feature end-to-end using **only your laptop and your phone**.
The laptop is the "server + extra users" machine; the phone is the real mobile client.

---

## 0. Device roles & key constraints

- **Laptop** runs: Postgres + LiveKit + Redis (Docker), the **server**, and the **Expo web
  build** in a browser. It can host extra users via **separate browser profiles / incognito
  windows** (User B, User C, …).
- **Phone** runs: the **Expo mobile app** (User A) — the real target.
- **Two real users** = phone (A) + one laptop browser (B).
- **Three+ users (group call)** = phone (A) + laptop normal window (B) + laptop
  incognito/second profile (C). Chrome profiles keep separate sessions/logins.
- **Mobile app on phone needs a dev build, not Expo Go.** `@rnmapbox/maps` and LiveKit RN
  use native modules. Build a dev client once (EAS build or local `expo run:android/ios`),
  then reuse it. Expo Go will crash on the map/call screens.
- **Same network first**, then a **cellular-vs-WiFi** pass to exercise TURN.
- Keep the **server terminal visible** — in dev, verification codes/links print there.

---

## 1. One-time environment setup

1. `docker compose up -d` → starts `db` + `livekit` + `redis`.
2. `server/.env`: DB URL, JWT secrets, `LIVEKIT_URL/KEY/SECRET`, `CLIENT_ORIGINS`
   (include Expo web origin, e.g. `http://localhost:8081`).
3. `mobile/` app config: Mapbox token, `SERVER_URL` = `http://<laptop-LAN-IP>:4000`,
   `LIVEKIT_URL` = `ws://<laptop-LAN-IP>:7880`.
4. Server: `npx prisma generate && npx prisma migrate deploy`.
5. `npm install` in `server/` and `mobile/`.
6. Build the phone dev client once; start it pointing at the laptop LAN IP.
7. Get laptop LAN IP (e.g. `192.168.x.x`); phone and laptop on same Wi-Fi.

**Pass criteria:** server boots, `GET /api/health` returns ok, phone app launches to the
auth screen without native crashes.

---

## 2. Auth & identity  (phone A + laptop B)

| # | Test | Steps | Expected |
|---|---|---|---|
| 2.1 | Signup with username | A signs up (name, @username, email, pw) | 201; verification code in server log |
| 2.2 | Duplicate username/email | Try same username again | 409 friendly error |
| 2.3 | Email verify | Enter code from server log | Verified; can sign in |
| 2.4 | Signin (email or @username) | A signs in both ways | Access token + session |
| 2.5 | Refresh (native) | Leave app idle >15m, reopen | New access token via SecureStore refresh |
| 2.6 | Signout | Sign out | Session cleared; refresh token revoked |
| 2.7 | Reset password | Request reset, use link/code | Password updated |

**Pass:** all auth flows work on phone; web (laptop) auth still works unchanged.

---

## 3. Friends graph  (A phone, B laptop)

| # | Test | Steps | Expected |
|---|---|---|---|
| 3.1 | Search by username/email | A searches B | B appears (not self) |
| 3.2 | Send request | A → B | Pending; B sees incoming request |
| 3.3 | Accept | B accepts | Both see each other in friends list |
| 3.4 | Decline | New request, B declines | Request gone; no friendship |
| 3.5 | Duplicate request | A → B again after accept | 409 / already friends |
| 3.6 | Unfriend | A removes B | Both lists update; presence stops |
| 3.7 | Block | A blocks B | No requests/presence/calls either way |
| 3.8 | Unblock | A unblocks | Normal interaction resumes |

**Pass:** state is consistent on both devices after each action (pull-to-refresh if needed).

---

## 4. Location sharing & consent  (A phone, B laptop)

| # | Test | Steps | Expected |
|---|---|---|---|
| 4.1 | Default off | New user, sharing off | Friends see you as NOT sharing / no live location |
| 4.2 | Toggle on | A enables "Share my location" | B sees A move live on map |
| 4.3 | Toggle off | A disables | A disappears from B's map immediately |
| 4.4 | Only friends | Non-friend C (incognito) | Never sees A even when A is sharing |
| 4.5 | Blocked user | After block | No location shown either direction |
| 4.6 | No history | Move around, then stop | Only current position; no trail persisted |
| 4.7 | Geolocation accuracy | A moves on phone | Marker updates smoothly; status moving/idle |

**Pass:** consent is enforced server-side (not just hidden in UI) — verify by toggling and
watching the other device, and by confirming a non-friend never receives the data.

---

## 5. 1:1 voice call  (A phone ↔ B laptop)

| # | Test | Steps | Expected |
|---|---|---|---|
| 5.1 | Invite | A calls B | B gets incoming-call screen |
| 5.2 | Accept + audio | B accepts | Two-way audio on both |
| 5.3 | Decline | B declines | A sees "declined"; call ends |
| 5.4 | Mute | Either mutes | Other side hears silence; icon state |
| 5.5 | Hangup | Either ends | Both leave cleanly |
| 5.6 | Non-friend call | C tries to call A | Blocked (token/call refused) |
| 5.7 | Reconnect | Drop Wi-Fi briefly | Call recovers or ends gracefully |

**Pass:** clear two-way audio; permission prompts handled on phone.

---

## 6. Group voice (ad-hoc)  (A phone + B laptop + C incognito)

| # | Test | Steps | Expected |
|---|---|---|---|
| 6.1 | Add participant | In 1:1, A adds C | C joins; all three hear each other |
| 6.2 | Late join | C joins after start | Sees current participants |
| 6.3 | Leave | C leaves | Others continue; participant list updates |
| 6.4 | Host ends | A ends | Call ends for everyone |

**Pass:** 3-way audio works across phone + 2 laptop sessions.

---

## 7. Push / background behavior  (phone)

| # | Test | Steps | Expected |
|---|---|---|---|
| 7.1 | Background incoming call | A app backgrounded, B calls | Push wakes A to incoming-call screen |
| 7.2 | Friend request push | B requests A while A backgrounded | Notification received |
| 7.3 | Foreground fallback | Push not configured | In-app banner still works |

**Note:** real push needs Expo push credentials / a physical device build; if not set up,
mark 7.1–7.2 as "pending prod infra" and rely on 7.3.

---

## 8. Cross-network / real-world  (phone on cellular, laptop on Wi-Fi)

- Repeat 5.1–5.5 and 6.1 with phone on **cellular** and laptop on **Wi-Fi** to force TURN.
- **Pass:** audio connects despite different networks (validates TURN config).

---

## 9. Regression & legacy

- Existing `client/` web app still signs in and shows presence against the extended server.
- `npm run typecheck && npm test` green in `server/` and `mobile/`.
- `docker compose down` then `up` restores a clean testable state.

---

## 10. Suggested execution order

1. Setup (§1) → 2. Auth → 3. Friends → 4. Consent/presence → 5. 1:1 call →
6. Group call → 7. Push/background → 8. Cross-network → 9. Regression.

Each numbered table is a gate: don't move on until its **Pass** line holds on both devices.

---

## Device cheat-sheet

| Scenario | User A | User B | User C |
|---|---|---|---|
| 2 users | Phone app | Laptop browser (normal) | — |
| 3 users | Phone app | Laptop browser (normal) | Laptop incognito / 2nd profile |
| Cross-network | Phone on cellular | Laptop on Wi-Fi | Laptop incognito on Wi-Fi |