# Database

Postgres via Prisma. Schema: `server/prisma/schema.prisma`.
Migrations: `server/prisma/migrations/`.

## Models

### User
| Field | Type | Notes |
|---|---|---|
| `id` | String (cuid) | PK |
| `name` | String | Display name |
| `username` | String | Unique, lowercase, `[a-z0-9_]` |
| `email` | String | Unique |
| `color` | String | Marker/avatar color |
| `icon` | String | Marker icon key (default `person`) |
| `shareLocation` | Boolean | Default `false` (opt-in) |
| `passwordHash` | String | argon2 |
| `emailVerified` | DateTime? | Verification timestamp |
| `passwordResetHash` / `passwordResetExpires` | String? / DateTime? | Reset flow |
| `verifyHash` / `verifyExpires` | String? / DateTime? | Email verification |
| `createdAt` / `updatedAt` | DateTime | |

Relations: `refreshTokens`, `friendsA`/`friendsB`, `requestsSent`/`requestsReceived`,
`blocksMade`/`blocksReceived`.

### RefreshToken
`id`, `userId`, `tokenHash` (unique, sha256), `expiresAt`, `revokedAt`, `createdAt`.
Rotated on every refresh; reuse of a revoked token revokes the family.

### Friendship
Canonical pair `userAId` < `userBId`, unique `(userAId, userBId)`.
Created when a request is accepted; deleted on unfriend/block.

### FriendRequest
`fromId`, `toId`, `status` (`pending` | `accepted` | `declined`), unique `(fromId, toId)`.

### Block
`blockerId`, `blockedId`, unique `(blockerId, blockedId)`.
Blocks remove any friendship and pending requests.

## Indexing
- `User.username` (unique + index), `User.email` (unique).
- `Friendship(userAId)`, `Friendship(userBId)`, unique pair.
- `FriendRequest(toId)`, unique `(fromId, toId)`.
- `Block(blockerId)`, unique pair.

## Migrations

```bash
cd server
npx prisma migrate deploy      # apply committed migrations
npx prisma migrate dev --name <change>   # create a new migration (interactive)
npx prisma generate            # regenerate client after schema changes
```

Existing dev databases may need `npx prisma migrate reset` when adding required
columns (e.g. the `username` backfill in `weway_social`).

## Not stored
- **Location history** — presence is in-memory only.
- **Call records** — calls are ephemeral (no `Call` table in v1).