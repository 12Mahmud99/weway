# Architecture Decision Records

A log of significant decisions. Format: context → decision → consequences.

## ADR-001: Mobile client is Expo (React Native), one codebase
- **Context:** Product is mobile-first (iOS + Android) but also needs web.
- **Decision:** Use Expo to build iOS, Android, and Web from one `mobile/` codebase;
  keep the legacy `client/` web app working.
- **Consequences:** One primary client; Mapbox native requires a dev build (not Expo Go);
  web uses mapbox-gl via a platform abstraction.

## ADR-002: Voice via LiveKit (SFU)
- **Context:** Need 1:1 and ad-hoc group audio with NAT traversal.
- **Decision:** Use LiveKit for media (SFU + built-in TURN); server mints tokens and
  signals membership over Socket.IO. Self-hosted in dev, managed for production.
- **Consequences:** No self-managed WebRTC mesh; scales to group calls; requires LiveKit
  infra and TURN for restrictive networks.

## ADR-003: Global opt-in location sharing
- **Context:** "Show friends where I am when I allow it."
- **Decision:** A single `shareLocation` toggle per user, default `false`. When on, all
  accepted friends see the user live.
- **Consequences:** Simple, clear consent; no per-friend granularity in v1.

## ADR-004: Live-only presence, no history
- **Context:** Privacy and storage simplicity.
- **Decision:** Presence is in-memory; no location history is persisted.
- **Consequences:** Minimal storage and privacy risk; no timeline feature.

## ADR-005: Identity = unique @username + email
- **Context:** Friends need a memorable lookup handle.
- **Decision:** Add unique `username` (chosen at signup); add friends by username or email.
- **Consequences:** Searchable identity; usernames are unique and normalized.

## ADR-006: Ad-hoc group calls (no persistent groups)
- **Context:** Group voice without managing group entities.
- **Decision:** Calls are ephemeral; participants are added on the fly.
- **Consequences:** Simpler data model; no saved circles in v1.

## ADR-007: Dual-mode refresh tokens
- **Context:** Web prefers httpOnly cookies; native has no cookie jar.
- **Decision:** Web uses cookies; mobile (`X-Client-Platform: mobile`) receives the
  refresh token in the body and stores it in SecureStore.
- **Consequences:** One auth service supports both; native must store tokens securely.

## ADR-008: Friend/consent-filtered presence
- **Context:** Presence must respect friendship and consent.
- **Decision:** Broadcast per socket only friends with `shareLocation` on; friend IDs
  cached (15s TTL); self/non-friends/blocked excluded.
- **Consequences:** Privacy enforced server-side; cache keeps it efficient at friend scale.