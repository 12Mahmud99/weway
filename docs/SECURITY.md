# Security

## Authentication
- Passwords hashed with **argon2**.
- Short-lived **access tokens** (JWT, default 15m) + rotating **refresh tokens**
  (default 7d, sha256-hashed at rest, single-use, reuse detection revokes the family).
- Web clients store the refresh token in an **httpOnly, SameSite** cookie scoped to
  `/api/auth`. Mobile clients receive it in the body and store it in
  `expo-secure-store` (never AsyncStorage).
- Email verification required before signin.

## Secrets
- JWT/LiveKit secrets come from env (`server/.env`), validated by zod at boot.
- `.env` is gitignored; never commit secrets. Rotate any exposed secret.
- Generate fresh `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` per environment.

## Authorization
- All `/api/users`, `/api/friends`, `/api/calls` routes require a valid access token.
- Friends can only call friends; blocked users cannot request, see, or call each other.
- Call tokens are granted only after server-side friend/block checks.

## Location privacy (core)
- **Opt-in**: `shareLocation` defaults to `false`.
- **Friend-scoped**: presence is filtered per socket to accepted friends only.
- **No history**: locations are in-memory and never persisted.
- **Block-aware**: blocked users never receive each other's presence.
- Add a privacy policy before shipping (location data is sensitive).

## Input validation
- All external input validated with **zod** (body, query, socket payloads).
- Socket `location:update` validated with finite/bounds checks.

## Transport
- CORS restricted to configured origins in production.
- `helmet` enabled; global + auth rate limiting.
- Use HTTPS in production (`COOKIE_SECURE=true`).

## Dependencies
- Prefer existing, maintained dependencies; review before adding.
- Run `npm audit` and address high/critical findings.