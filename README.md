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
The first map-first frontend prototype is implemented on `main`. The founder has approved the current minimalist desktop and mobile design as the MVP visual baseline. The founder-provided preview confirms that OpenStreetMap tiles and sample rental price markers render in Google AI Studio.

The application currently uses six clearly labelled local sample listings. Supabase configuration is optional; without both environment variables, the app defaults to demo mode. Owner accounts, persistent property management, real contact delivery, security policies, and production launch remain future work.

See [PROJECT_PLAN.md](./PROJECT_PLAN.md), [docs/DECISIONS.md](./docs/DECISIONS.md), and [docs/AI_STUDIO_WORKFLOW.md](./docs/AI_STUDIO_WORKFLOW.md).

## Local Development & Hosting

### Prerequisites
- Node.js 20+ (tested on Node.js 22) and `npm`

### Installation & Local Run
```bash
npm install
cp .env.example .env.local   # Optional in M1; do not commit .env.local
npm run dev
```
The local Vite server listens on `http://localhost:3000`.

### Quality Checks & Production Build
```bash
npm run typecheck
npm run lint
npm run build
```
`npm run build` outputs a static bundle to `dist/`. These checks are configured; their successful execution still needs to be recorded before release.

### Hosting (Vercel / Static Hosts)
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Environment variables:** Leave `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` unset for demo discovery, or configure them in your host's project settings for the backend milestone. Never commit secrets to Git.
