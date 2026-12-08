# RepReaper Admin (`admin`)

Standalone React 19 + Vite 8 administration and governance portal for managing users, exercises, foods, routine templates, competitions, and moderation queues.

## Configuration

Copy `.env.example` to `.env` and set:

- `VITE_ADMIN_CLERK_PUBLISHABLE_KEY` — Publishable key for the dedicated Admin Clerk application
- `VITE_API_BASE_URL` — RepReaper API base URL (e.g. `https://api.example.com/api/v1`)
- `VITE_API_TIMEOUT_MS` — Request timeout in milliseconds (default `15000`)
- `VITE_ATHLETE_APP_URL` — Optional URL to the Athlete Web App

## Separate Clerk Application Setup

The admin portal uses its own Clerk application so administrator sessions remain isolated from the athlete app:

1. Create a dedicated Clerk application and configure its allowed origin (`http://localhost:5174` locally, or your production admin domain).
2. Set `VITE_ADMIN_CLERK_PUBLISHABLE_KEY` in the admin environment.
3. Set `ADMIN_CLERK_PUBLISHABLE_KEY`, `ADMIN_CLERK_SECRET_KEY`, and `ADMIN_CLIENT_ORIGIN` in the backend environment.
4. Add the initial administrator's email to `SUPER_ADMIN_EMAILS` or Clerk user ID to `ADMIN_CLERK_USER_IDS` in the backend environment.

## Scripts

```bash
npm run dev      # Start Vite dev server (default port 5174)
npm test         # Run unit tests
npm run lint     # Run Oxlint
npm run build    # Build production bundle to dist/
```
