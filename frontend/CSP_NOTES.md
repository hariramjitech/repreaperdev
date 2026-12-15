# Content-Security-Policy Notes (`frontend/vercel.json`)

- **`connect-src` tightening**: Removed the wildcard `https://*.vercel.app` so API requests are restricted to `'self'`, the production backend origin (`https://repreaperback.vercel.app`), and Clerk telemetry/auth endpoints.
- **Why `'unsafe-inline'` remains in `script-src`**:
  1. `frontend/index.html` contains an inline theme bootstrap `<script>` (reading `localStorage.getItem('rr-theme')` before first paint to prevent light/dark flash) and an inline `onload="this.media='all'"` handler on the Google Fonts stylesheet.
  2. Clerk (`@clerk/react` / ClerkJS) and Cloudflare Turnstile (`challenges.cloudflare.com`) can rely on inline script/bootstrap patterns during authentication flows, and static `vercel.json` headers on a Vite SPA cannot emit per-request CSP nonces without SSR/Edge middleware.
  3. Future hardening path: extract the theme script to a small external script or CSP SHA-256 hash, replace the font `onload` attribute, and verify Clerk's strict-CSP mode in staging before dropping `'unsafe-inline'`.
