# Audit Fixes & Changes Summary

## Commit Queue Baseline
- **`9a1f17d`** — Committed the 60 pending files in the working tree (`feat: add linear Arise progression, streaks, nutrition manager, and smart-search filters`) after verifying lint, unit tests, and production builds across `backend/`, `frontend/`, and `admin/`.

---

## Fixes Applied

### 1. Self-Contained Backend Unit Tests
- **What changed**:
  - Created `backend/tests/setup-env.js` to preload safe dummy values for `NODE_ENV=test`, `MONGODB_URI`, `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `ADMIN_CLERK_PUBLISHABLE_KEY`, `ADMIN_CLERK_SECRET_KEY`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`.
  - Updated `backend/package.json` `"test"` script to preload `./tests/setup-env.js` via `--require`.
  - Updated `backend/tests/unit/issues-fixes.test.js` to mock `adminClerkClient.invitations` alongside `clerkClient.invitations` so the test does not depend on matching athlete/admin Clerk keys.
  - Verified `.github/workflows/ci.yml` requires no repository secrets for `npm run lint`, `npm test`, `npm run build`, or `vercel.json` validation.
- **Files changed**:
  - `backend/tests/setup-env.js` (created)
  - `backend/package.json`
  - `backend/tests/unit/issues-fixes.test.js`

### 2. Async Scrypt Passcodes, Migration Script & Join Rate Limit
- **What changed**:
  - Converted `hashPasscode` and `verifyPasscode` in `backend/src/utils/passcode.js` to async `crypto.scrypt` (promisified), added malformed `scrypt$` guards, replaced legacy plaintext `===` with constant-time SHA-256 `crypto.timingSafeEqual`, and documented the removal condition in a `TODO`.
  - Updated all `hashPasscode` / `verifyPasscode` callers in `backend/src/services/competition.service.js` and `backend/src/services/social.service.js` to `await` them.
  - Added `backend/src/scripts/migratePasscodes.js` supporting `--dry-run` and count-only logging (no passcode values logged) to hash legacy competition passcodes lacking the `scrypt$` prefix.
  - Added `competitionJoinLimiter` (`createCompetitionJoinLimiter`, 5 attempts per 10 minutes per `user+competition`, HTTP 429) to `backend/src/middleware/rateLimit.middleware.js` and mounted it on `POST /api/v1/competitions/:id/join` in `backend/src/routes/competition.routes.js`.
- **Files changed**:
  - `backend/src/utils/passcode.js`
  - `backend/src/scripts/migratePasscodes.js` (created)
  - `backend/src/services/competition.service.js`
  - `backend/src/services/social.service.js`
  - `backend/src/middleware/rateLimit.middleware.js`
  - `backend/src/routes/competition.routes.js`
- **Tests added**:
  - `backend/tests/unit/passcode-and-join-limit.test.js` (4 tests covering async hashing/verification, legacy fallback, malformed stored hashes, competition service async integration, migration dry-run/apply count logging, and 429 rate-limit enforcement per `user+competition`).

### 3. Bodyweight Requirement for Relative-Strength Scoring
- **What changed**:
  - Updated `submitEntry` in `backend/src/services/competition.service.js` to reject `RELATIVE_STRENGTH` submissions with HTTP 400 (`BODYWEIGHT_REQUIRED`) when the athlete profile has no valid positive bodyweight instead of silently defaulting to 75 kg.
  - Created `frontend/src/features/competitions/components/SubmitErrorAlert.js` (`normalizeSubmitError` + `SubmitErrorAlert`) and wired it into `frontend/src/features/competitions/pages/CompetitionDetailsPage.jsx` to show a `/profile` link when bodyweight is required.
- **Files changed**:
  - `backend/src/services/competition.service.js`
  - `frontend/src/features/competitions/components/SubmitErrorAlert.js` (created)
  - `frontend/src/features/competitions/pages/CompetitionDetailsPage.jsx`
- **Tests added**:
  - `backend/tests/unit/competition-bodyweight.test.js` (3 tests for missing/invalid weight rejection, valid weight scoring, and non-bodyweight mode allowance).
  - `frontend/tests/competition-bodyweight-error.test.mjs` (render + error normalization test verifying `/profile` link rendering).

### 4. CSP Hardening (`frontend/vercel.json` & `admin/vercel.json`)
- **What changed**:
  - Removed the wildcard `https://*.vercel.app` from `connect-src` in both `frontend/vercel.json` and `admin/vercel.json`, keeping the exact production API origin (`https://repreaperback.vercel.app`) and Clerk endpoints.
  - Kept `'unsafe-inline'` in `script-src` and documented why in `frontend/CSP_NOTES.md` and `admin/CSP_NOTES.md` (pre-paint theme script and font `onload` handler in `frontend/index.html`, Clerk/Cloudflare Turnstile runtime behavior, and static Vite SPA hosting without per-request nonces).
  - Validated JSON parsing and CSP directives for both `vercel.json` files.
- **Files changed**:
  - `frontend/vercel.json`
  - `admin/vercel.json`
  - `frontend/CSP_NOTES.md` (created)
  - `admin/CSP_NOTES.md` (created)

### 5. PWA Manifest Icons & Social Metadata
- **What changed**:
  - Generated `192x192`, `512x512`, and `512x512` maskable PNG icons from `admin/public/brand/RepReaper_Symbol_Icon_Reaper_Red_512x512.png` and updated `frontend/public/manifest.webmanifest` with accurate `sizes` and `purpose` values.
  - Generated `frontend/public/og-image.png` (1200x630) from the brand symbol and wordmark assets.
  - Updated `frontend/index.html` with `<link rel="canonical" href="https://repreaper.vercel.app/" />`, `og:url`, absolute `og:image` (`1200x630`), and `twitter:image` pointing to `https://repreaper.vercel.app/og-image.png`.
- **Files changed**:
  - `frontend/public/icon-192x192.png` (created)
  - `frontend/public/icon-512x512.png` (created)
  - `frontend/public/icon-maskable-512x512.png` (created)
  - `frontend/public/og-image.png` (created)
  - `frontend/public/manifest.webmanifest`
  - `frontend/index.html`
- **Tests added**:
  - `frontend/tests/pwa-and-metadata.test.mjs` (manifest icon & HTML social metadata verification).

### 6. Production Preview CORS Startup Warning
- **What changed**:
  - Added `warnOnProductionPreviewCors` in `backend/src/app.js` and invoked it at module startup so `NODE_ENV=production` with `ALLOW_VERCEL_PREVIEW_ORIGINS=true` emits a structured `logger.warn` alert.
- **Files changed**:
  - `backend/src/app.js`
- **Tests added**:
  - `backend/tests/unit/cors-warning.test.js` (verifies startup warning triggers only when `NODE_ENV=production` and `ALLOW_VERCEL_PREVIEW_ORIGINS=true`).

---

## Skipped / Not Verified Locally
- **Production passcode migration**: `backend/src/scripts/migratePasscodes.js` was verified with unit tests (`--dry-run` and apply logic); it was **not** executed against the production MongoDB database (requires explicit operator execution).
- **Production environment variables**: Confirm `ALLOW_VERCEL_PREVIEW_ORIGINS=false` and exact `CORS_ORIGINS` domains in the Vercel backend dashboard.
- **Live Clerk / browser / mobile E2E testing**: Not performed in this local environment; all verification was via static lint, Node unit/component tests, and production Vite builds.
- **4 pre-existing skipped backend tests**: 4 tests in the existing backend unit suite remain skipped as before.
