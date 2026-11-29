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
- Supabase PostgreSQL, Auth and Storage
- Vercel hosting

## Current status
The map-first frontend is implemented and the founder-approved minimalist desktop/mobile design is the visual baseline. The current preview uses six clearly labelled local sample listings.

Backend integration is now in progress on `feature/m2-supabase-backend`. The initial SQL migration and setup guide are prepared, but they have not yet been applied to a live Supabase project. Until project credentials are configured, the app should remain in local demo mode.

- [Project plan](./PROJECT_PLAN.md)
- [Architecture decisions](./docs/DECISIONS.md)
- [Supabase setup guide](./docs/SUPABASE_SETUP.md)
- [Initial Supabase migration](./supabase/migrations/202611290001_initial_schema.sql)
- [AI Studio workflow](./docs/AI_STUDIO_WORKFLOW.md)

## Local Development

### Prerequisites
- Node.js 20+ and npm

### Installation and run
```bash
npm install
cp .env.example .env.local
npm run dev
```
The local Vite server listens on `http://localhost:3000`. Supabase variables are optional for demo mode.

### Quality scripts
```bash
npm run typecheck
npm run lint
npm run build
```
These scripts are configured. Their execution results must be recorded during release preparation.

### Environment variables
Set these in local `.env.local` or AI Studio's environment/secrets configuration:
```dotenv
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```
Use only the Supabase Project URL and publishable key in the browser. Never expose `sb_secret_`, `service_role`, database passwords, or connection strings.
