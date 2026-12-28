# Security Specification — Bangkok Flood Defense 3D

## 1. Data Invariants
1. **Identity Ownership**: Every document in `/leaderboard/{entryId}` must have `entryId == request.auth.uid` and `data.uid == request.auth.uid`.
2. **PII Isolation**: Player `email` is stored strictly in `/players/{userId}/private/profile`, readable and writable only when `request.auth.uid == userId`. Zero PII exists in `/leaderboard/{entryId}`.
3. **Strict Shape & Size**: All strings enforce `size() >= min && size() <= max`; all IDs match `^[a-zA-Z0-9_\-]+$`; all numbers enforce realistic min/max bounds (`bestScore <= 500000`, `bestSafetyPct <= 100`, `highestWave <= 10`).
4. **Immutable Records**: `createdAt` and `uid` cannot change on update. Match history entries in `/players/{userId}/history/{matchId}` are append-only (`allow update: if false`).
5. **Server Timestamps**: `createdAt` and `updatedAt` must equal `request.time`.
6. **Verified Accounts**: All writes require `request.auth.token.email_verified == true`.
7. **Bounded Public List Queries**: `/leaderboard` `allow list` validates `resource.data.bestScore >= 0` and `request.query.limit <= 50`.

## 2. The "Dirty Dozen" Attack Payloads
1. **UID Spoofing on Leaderboard Create**: `{ uid: "victim_uid", ... }` by `attacker_uid` -> DENIED (`entryId == request.auth.uid && incoming().uid == request.auth.uid`).
2. **Shadow Field Injection**: `{ ..., isAdmin: true }` on `/leaderboard/{uid}` -> DENIED (`hasOnly(...)` keys gate).
3. **Score Overflow Exploit**: `{ ..., bestScore: 999999999 }` -> DENIED (`bestScore <= 500000`).
4. **Safety Percentage Poisoning**: `{ ..., bestSafetyPct: 150 }` -> DENIED (`bestSafetyPct <= 100`).
5. **Forged Timestamp**: `{ ..., createdAt: "2020-01-01T00:00:00Z" }` -> DENIED (`createdAt == request.time`).
6. **Cross-User Private Profile Read**: `GET /players/victim_uid/private/profile` by `attacker_uid` -> DENIED (`userId == request.auth.uid`).
7. **Cross-User Match History Read**: `LIST /players/victim_uid/history` by `attacker_uid` -> DENIED (`userId == request.auth.uid`).
8. **Mutating Historical Match**: `UPDATE /players/uid/history/match1` -> DENIED (`allow update: if false`).
9. **ID Poisoning Attack**: `CREATE /leaderboard/bad$id!...` -> DENIED (`isValidId(entryId)`).
10. **Oversized Display Name**: `{ ..., displayName: "A".repeat(200) }` -> DENIED (`displayName.size() <= 50`).
11. **Unverified Email Write**: Google/Auth token with `email_verified: false` writing `/leaderboard/{uid}` -> DENIED (`isVerified()`).
12. **Unbounded Leaderboard Scrape**: `LIST /leaderboard` with `limit(1000)` -> DENIED (`request.query.limit <= 50`).
