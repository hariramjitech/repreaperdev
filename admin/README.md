# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.

## Separate admin sign-in

The admin portal uses its own Clerk application so it can have a separate browser session from the athlete app.

1. Create a second Clerk application and configure its allowed application origin (locally, `http://localhost:5174`; in production, the admin domain such as `https://admin.example.com`).
2. Set `VITE_ADMIN_CLERK_PUBLISHABLE_KEY` in `admin/.env.local` to that application's publishable key.
3. Set `ADMIN_CLERK_PUBLISHABLE_KEY` and `ADMIN_CLERK_SECRET_KEY` in `backend/.env` to the same application's keys. Set `ADMIN_CLIENT_ORIGIN` to the admin app origin.
4. Add the admin account's verified email to `SUPER_ADMIN_EMAILS` in `backend/.env`, or its admin-app Clerk user ID to `ADMIN_CLERK_USER_IDS`.
5. Restart the admin app and backend.

Keep the admin secret key only in the backend environment. The backend verifies each portal's token with that portal's Clerk application and still checks the database role for admin access. A matching verified email in both Clerk applications links to the same RepReaper user; use different emails if you need separate RepReaper accounts and roles.
