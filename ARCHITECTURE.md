# RepReaper System Architecture

## 1. High-Level Topology

RepReaper is organized as three decoupled deployables sharing a domain-driven contract:

- **`backend/` (`Express 5` + `Mongoose 9` + `Zod 4`)**: Stateless REST API (`/api/v1/*`) handling authentication verification, transactional progression math, workout logging, nutrition tracking, competitions, and admin governance.
- **`frontend/` (`React 19` + `Vite 8` + `TanStack Query v5` + `Zustand`)**: Athlete web & mobile-first PWA client with route-level code splitting, centralized query keys (`src/lib/queryKeys.js`), and local workout backup persistence.
- **`admin/` (`React 19` + `Vite 8`)**: Dedicated moderation, catalog management (exercises, Indian food catalog, routine templates), competition judging, and DPDP user governance portal.

## 2. Authentication, RBAC & Security

- **Dual-Portal Clerk Verification (`backend/src/middleware/auth.middleware.js`)**: Tokens are verified against the portal's assigned Clerk application (`X-RepReaper-App` header selects Athlete vs. Admin Clerk keys).
- **Database-Enforced Roles (`requireRole`)**: Roles (`ATHLETE`, `COACH`, `ORGANIZER`, `ADMIN`, `SUPER_ADMIN`) are resolved from MongoDB `UserModel`, never from client headers or unverified JWT claims.
- **Account Status Enforcement**: `SUSPENDED` and `DELETED` accounts are blocked across authenticated endpoints including `/api/v1/auth/sync`.
- **Input Sanitization & Validation**: Every request body, query, and param is stripped of MongoDB `$`/`.` operator keys and prototype-pollution keys (`__proto__`, `constructor`, `prototype`) before Zod schema validation.
- **Webhook Integrity (`backend/src/routes/webhook.routes.js`)**: Clerk webhooks (`user.deleted`) are mounted before `express.json()` and verified with Svix raw-body signatures.

## 3. Data Integrity & Progression Engine

- **Transactional Writes**: Workout completion, workout edit/delete XP reversion, Sanctuary of Rest claims, and competition submission reviews execute inside MongoDB transactions (`mongoose.startSession()`).
- **Idempotent Ledger (`ProgressionLedgerModel`)**: Progression grants and edit corrections are recorded in an append-only ledger to prevent duplicate awards on retries.
- **Optimistic Concurrency**: Active workout set syncing enforces monotonic `expectedRevision` checks to prevent stale client overwrites.
- **Tiered Progression**:
  - **Standard XP**: 7-level Reaper Rank ladder up to `MAX_XP` (7,440 XP).
  - **Blood Ascendance**: Unlocked at `MAX_XP`, tracking 7 Blood levels up to `MAX_BLOOD` (7,000 Blood).
  - **Paragon Overflow**: Infinite prestige tracking beyond `MAX_XP` + `MAX_BLOOD`.

## 4. Caching, Rate Limiting & Background Processing

- **L2 Cache & Rate Limiting**: Redis-backed (`ioredis`) with graceful in-memory fallback when `REDIS_URL` is unconfigured.
- **Workout Post-Processing (`backend/src/queues/workoutQueue.js`)**: Uses BullMQ on persistent Node servers and runs inline on serverless (`VERCEL=1`) to guarantee leaderboard cache invalidation completes before response teardown.
- **Health Probes (`GET /api/v1/health`)**: Returns `200 ONLINE` when MongoDB is connected and `503 DEGRADED` when disconnected.
