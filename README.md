# RepReaper

Strength training, progressive overload analytics, nutrition tracking, and verified gym competition platform.

## Service Architecture

RepReaper is structured as three independent deployables so each service can be built, deployed, and scaled separately with fault isolation:

```text 
repreaper/
├── backend/    # Express 5 + Mongoose 9 + Zod 4 + Clerk + Redis/BullMQ REST API
├── frontend/   # React 19 + Vite 8 + Tailwind CSS v4 + TanStack Query + Zustand Athlete App
└── admin/      # React 19 + Vite 8 + Clerk Administration & Governance Portal
```

- If the **API (`backend/`)** is unavailable, the Athlete App continues serving cached UI and local workout drafts (`useWorkoutStore`), and both web portals surface non-blocking retry banners.
- If the **Athlete App (`frontend/`)** or **Admin Portal (`admin/`)** is down or redeploying, the remaining portal and core API continue operating independently.

## Prerequisites

- **Node.js** `>= 20.0.0`
- **MongoDB** (Atlas replica set recommended for multi-document transactions)
- **Clerk** (separate applications recommended for Athlete and Admin portals)
- **Redis** (optional in local development; recommended in production for distributed rate limiting, caching, and BullMQ)

## Local Development

Install dependencies and configure `.env` inside each service directory:

```bash
# 1. API Service
cd backend
cp .env.example .env
npm install
npm run dev

# 2. Athlete Web App
cd frontend
cp .env.example .env
npm install
npm run dev

# 3. Admin Portal
cd admin
cp .env.example .env
npm install
npm run dev
```

## Independent Production Deployment

Deploy each directory (`backend/`, `frontend/`, `admin/`) as a separate project/service:

1. **API (`backend/`)**: Configure `MONGODB_URI`, `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `ADMIN_CLERK_PUBLISHABLE_KEY`, `ADMIN_CLERK_SECRET_KEY`, `CLIENT_ORIGIN`, `ADMIN_CLIENT_ORIGIN`, and optional `REDIS_URL`. Health probe: `GET /api/v1/health`.
2. **Athlete App (`frontend/`)**: Configure `VITE_CLERK_PUBLISHABLE_KEY`, `VITE_API_BASE_URL` (pointing to the deployed API `/api/v1`), and optional `VITE_ADMIN_URL`.
3. **Admin Portal (`admin/`)**: Configure `VITE_ADMIN_CLERK_PUBLISHABLE_KEY`, `VITE_API_BASE_URL` (pointing to the deployed API `/api/v1`), and optional `VITE_ATHLETE_APP_URL`.

## Verification Commands

Run inside each service directory (`backend/`, `frontend/`, `admin/`):

- **Backend tests**: `npm --prefix backend test`
- **Frontend tests / lint / build**: `npm --prefix frontend test`, `npm --prefix frontend run lint`, `npm --prefix frontend run build`
- **Admin tests / lint / build**: `npm --prefix admin test`, `npm --prefix admin run lint`, `npm --prefix admin run build`
