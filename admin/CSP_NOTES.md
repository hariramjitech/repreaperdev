# Content-Security-Policy Notes (`admin/vercel.json`)

- **`connect-src` tightening**: Removed the wildcard `https://*.vercel.app` so API requests are restricted to `'self'`, the production backend origin (`https://repreaperback.vercel.app`), and Clerk telemetry/auth endpoints.
- **Why `'unsafe-inline'` remains in `script-src`**:
  1. Clerk (`@clerk/react` / ClerkJS) and Cloudflare Turnstile (`challenges.cloudflare.com`) can rely on inline script/bootstrap patterns during admin portal authentication flows.
  2. Static `vercel.json` headers on a Vite SPA cannot generate per-request cryptographic CSP nonces without Edge/SSR middleware.
  3. Future hardening path: test Clerk's strict-CSP / nonce mode with Vercel Edge Middleware in staging before removing `'unsafe-inline'`.
