# PalamNest

A map-first, hyperlocal rental discovery platform starting with Palam, Delhi. PalamNest helps people relocating to the area discover rental homes, understand nearby facilities, and contact property owners.

## MVP scope
- Interactive Palam map with rental price markers
- Property details, photos, rent and deposit
- Search and filters (rent, BHK, property type, furnishing, availability)
- Nearby places and approximate distance information
- Renter browsing and owner accounts
- Owner dashboard to create, edit, mark unavailable, and remove listings
- Owner contact requests with privacy-conscious disclosure
- Admin moderation of listings
- Responsive mobile-first interface

## Deliberately deferred
Replace Me, paid local inspections, WhatsApp automation, AI calling, payments, and advanced route planning are not part of the first MVP.

## Proposed stack
- React + TypeScript + Vite
- Tailwind CSS
- Leaflet + OpenStreetMap
- Supabase (PostgreSQL, Auth, Storage)
- Vercel hosting

## Development principles
1. Never present demo data as real available rentals.
2. Do not expose owners' private phone numbers or exact residential addresses publicly by default.
3. Apply Supabase Row Level Security to all user-owned data.
4. Keep secrets in environment variables; never commit credentials.
5. Prefer small, reviewable commits and pull requests.
6. Test build, mobile layouts, map interactions, authorization, and listing flows before release.

## Current status
The map-first frontend and Milestone 2 Supabase backend integration are implemented. The founder has approved the minimalist desktop and mobile design as the MVP visual baseline (see [ADR-009](./docs/DECISIONS.md)), and founder-provided Google AI Studio preview screenshots confirm that OpenStreetMap tiles and rental price markers render.

When Supabase environment variables are unset, the application automatically runs in **Demo Mode** with six clearly labelled local sample listings. When configured, PalamNest connects to Supabase (`public_properties`, Supabase Auth, Owner Dashboard property CRUD, `property-images` Storage uploads, and RLS-protected `contact_requests`) without silently falling back to demo data on database errors.

See [PROJECT_PLAN.md](./PROJECT_PLAN.md), [docs/DECISIONS.md](./docs/DECISIONS.md), [docs/SUPABASE_SETUP.md](./docs/SUPABASE_SETUP.md), and [docs/AI_STUDIO_WORKFLOW.md](./docs/AI_STUDIO_WORKFLOW.md).

## Local Development & Hosting

### Prerequisites
- Node.js 20+ (tested on Node.js 22) and `npm`

### Installation & Local Run
```bash
npm install
cp .env.example .env.local   # Optional; defaults to Demo Mode when unset
npm run dev
```
`npm run dev` runs `server.ts` (Express + Vite middlewares) on `http://localhost:3000`.
`GET /api/config` reads `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` (with `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` fallback) from server-side `process.env` and never exposes `service_role` or `sb_secret_` keys.

### Quality Checks & Production Build
```bash
npm run typecheck
npm run lint
npm run build
npm start
```
`npm run build` outputs the frontend bundle to `dist/`, and `npm start` serves both `GET /api/config` and `dist/`.

### Hosting (Full-Stack Node / Static Hosts)
- **Full-stack Node host (Google AI Studio / Cloud Run):** Run `npm run build` then `npm start`, setting `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` as server environment variables.
- **Static host (Vercel):** Build command `npm run build`, output directory `dist`, and leave `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` unset for demo discovery or configure them using the same Project URL and Publishable Key. Never commit secrets to Git.
