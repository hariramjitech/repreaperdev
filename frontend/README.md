# RepReaper Web (`frontend`)

Athlete-facing React 19 + Vite 8 web application for workout logging, progressive overload analytics, nutrition tracking, and verified competitions.

## Configuration

Copy `.env.example` to `.env` and set:

- `VITE_CLERK_PUBLISHABLE_KEY` — Clerk publishable key for the Athlete application
- `VITE_API_BASE_URL` — RepReaper API base URL (e.g. `https://api.example.com/api/v1`)
- `VITE_API_TIMEOUT_MS` — Request timeout in milliseconds (default `15000`)
- `VITE_ADMIN_URL` — Optional URL to the Admin Portal

## Scripts

```bash
npm run dev      # Start Vite dev server (default port 5173)
npm test         # Run unit tests
npm run lint     # Run Oxlint
npm run build    # Build production bundle to dist/
```
