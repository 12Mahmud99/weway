# Testing

## Server (`server/`)

Framework: **Vitest** + **supertest** for integration.

```bash
cd server
npm run typecheck     # tsc --noEmit
npm test              # vitest run
```

Coverage:
- `src/validators/auth.test.ts` — input validation.
- `src/app.test.ts` — auth flow (signup → verify → signin → refresh → signout),
  mobile refresh-token-in-body, duplicate signup.
- `src/friends.test.ts` — request/accept/list/unfriend, block, search.
- `src/realtime/index.test.ts` — friend/consent-filtered presence, non-friend isolation.

Integration tests use the real Postgres (via `DATABASE_URL`); the auth rate limiter
is relaxed when `NODE_ENV=test`. Tests clean up the users they create.

## Mobile (`mobile/`)

Framework: **Vitest**.

```bash
cd mobile
npx tsc --noEmit      # typecheck
npm test              # unit tests (stores, services)
npx expo export --platform web   # verify the web bundle builds
```

## CI

`.github/workflows/ci.yml` runs typecheck, tests, and builds for client, server,
and mobile against a Postgres service.

## Manual testing

See `plans/weway-testing-roadmap.md` for the laptop + phone end-to-end test plan
(auth, friends, consent, 1:1/group calls, cross-network TURN).

## Guidelines

- Add regression tests for bug fixes.
- Test edge cases and failure scenarios (blocked users, non-friends, expired tokens).
- Do not weaken assertions to make failing code pass.