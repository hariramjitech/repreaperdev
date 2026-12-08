# Admin Bootstrap Guide

This document explains how to set up the first admin account after a fresh deployment or database reset.

## Overview

Admin promotion is handled automatically by the authentication middleware (`authenticateAndSyncUser`). When a user signs in through Clerk, the middleware checks whether their Clerk User ID or verified email matches the configured admin lists and auto-promotes them to `SUPER_ADMIN` status on first login.

---

## Configuration

Set one or both of the following environment variables in `backend/.env`:

### Option 1 — Promote by Clerk User ID (recommended)

```env
ADMIN_CLERK_USER_IDS=user_yourClerkId
```

You can find your Clerk User ID in the [Clerk Dashboard](https://dashboard.clerk.com) under **Users**.

To promote multiple admins, separate IDs with commas:

```env
ADMIN_CLERK_USER_IDS=user_abc123,user_xyz789
```

### Option 2 — Promote by Email Address

```env
SUPER_ADMIN_EMAILS=your@email.com
```

To promote multiple admins by email:

```env
SUPER_ADMIN_EMAILS=admin@example.com,second@example.com
```

---

## Steps to Bootstrap the First Admin

1. Add the appropriate env variable(s) to `backend/.env` as shown above.
2. Restart the backend server so the new env values are loaded.
3. Sign in to the app through the normal Clerk sign-in flow.
4. The middleware will detect your Clerk ID or verified email and auto-promote your account to `SUPER_ADMIN` on first login.
5. You can now access admin-only routes and the admin panel.

---

## After a Database Reset

If you wipe the database (e.g. in development), all user records are deleted. To re-establish admin access:

1. Ensure `ADMIN_CLERK_USER_IDS` or `SUPER_ADMIN_EMAILS` is still set in `.env`.
2. Sign back in to the app — the middleware will auto-provision a new user record and promote it to `SUPER_ADMIN` automatically.

> [!CAUTION]
> **Never clear production data without first confirming the target database connection string.**  
> Double-check `MONGODB_URI` in your production environment before running any destructive operations (e.g. `db.dropDatabase()`, migration scripts with `--drop`). Wiping the wrong database cannot be undone.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| Signed in but no admin access | Confirm your Clerk User ID or email exactly matches the env variable (no extra spaces) |
| Env variable not picked up | Restart the backend server after editing `.env` |
| Multiple admins needed | Add all Clerk IDs / emails as comma-separated values |
| DB was reset, still no admin | Sign out and sign back in to re-trigger middleware auto-promotion |
