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

## Status
Repository foundation stage. See [PROJECT_PLAN.md](./PROJECT_PLAN.md) and [docs/DECISIONS.md](./docs/DECISIONS.md).

The application scaffold will be added in the implementation milestone. Supabase keys must never be committed to tracked files.
