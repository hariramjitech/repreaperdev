# RepReaper

Full-stack strength training, progressive overload analytics, nutrition tracking, and verified gym competition platform.

## Repository Structure

```text
repreaper/
├── backend/    # Express 5 + Mongoose + Zod + Clerk + Redis/BullMQ REST API
├── frontend/   # React 19 + Vite + Tailwind CSS v4 + TanStack Query + Clerk Athlete App
└── admin/      # React 19 + Vite + Clerk Admin & Governance Portal
```

## Prerequisites

- **Node.js** `>= 20.0.0`
- **MongoDB** (Atlas replica set recommended for multi-document transactions)
- **Clerk** (separate or shared applications for Athlete & Admin portals)
- **Redis** (optional in local dev; recommended for production caching, rate limiting, and BullMQ)

## Quick Start

1. Configure environment variables from the templates:
   - `backend/.env.example` → `backend/.env`
   - `frontend/.env.example` → `frontend/.env`
   - `admin/.env.example` → `admin/.env`
2. Install dependencies in each package (`backend`, `frontend`, `admin`).
3. Run development servers:
   - `npm run dev:backend`
   - `npm run dev:frontend`
   - `npm run dev:admin`

## Verification Commands

Run from `repreaper/`:

- **Run all tests**: `npm test`
- **Run all linters**: `npm run lint`
- **Build production bundles**: `npm run build`
