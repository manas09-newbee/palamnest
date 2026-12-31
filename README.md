# PalamNest

A map-first, hyperlocal rental discovery platform starting with Palam, Delhi. PalamNest helps people relocating to the area discover rental homes, understand nearby facilities, and contact property owners safely.

## MVP scope
- Interactive Palam map with rental price markers and overlap separation
- Property details, fullscreen photo gallery, rent, deposit, and staleness indicators
- Search (locality, description, and amenities), filters (rent, BHK, type, furnishing, availability, saved shortlist), sorting, and shareable deep-link URLs
- Nearby places via a cached OpenStreetMap Overpass proxy (`/api/nearby`) with straight-line distance presentation and clickable pin focus
- Renter, owner, and admin accounts with fail-closed role verification, password reset, and profile settings (optional private phone)
- Owner dashboard to create, edit, reorder/compress photos, toggle availability without losing published status, and delete listings
- Two-way privacy-conscious contact requests (owner replies, opt-in phone sharing, status tracking, and optional email notifications)
- In-app Admin Moderation queue for pending listings and renter reports
- Responsive mobile-first interface with mobile navigation drawer

## Deliberately deferred
Paid local inspections, WhatsApp automation, AI calling, online rent/deposit payments, tenant background checks, and advanced route planning are not part of the first MVP.

## Stack
- React 19 + TypeScript + Vite
- Tailwind CSS v4
- Leaflet + OpenStreetMap (with cached `/api/nearby` Overpass proxy)
- Express 5 production server (`dist-server/server.mjs`) with CSP/security headers
- Supabase (PostgreSQL, Auth, Storage, optional Edge Functions)
- Vitest + Testing Library + GitHub Actions CI

## Development principles
1. Never present demo data as real available rentals.
2. Do not expose owners' private phone numbers or exact residential addresses publicly by default.
3. Apply Supabase Row Level Security and server-side RPCs to all user-owned and admin data.
4. Keep secrets in environment variables; never commit credentials.
5. Prefer small, reviewable commits and pull requests.
6. Test build, typecheck, lint, unit/component tests, mobile layouts, map interactions, and RLS workflows before release.

## Current status
Phases 1–3 of engineering hardening, core workflow completion, and release polish are implemented:
- **Phase 1 (Hardening & Bug Fixes):** DOM-safe Leaflet markers/tooltips (no XSS), persistent marker instances (no hover teardown or pan hijacking), cached `/api/nearby` Overpass proxy with fallback mirror and race-condition aborts, security headers/CSP, honest null placeholders, `ModalShell` Escape/backdrop dismissal, and SQL migration `202612310001_security_hardening_and_privacy.sql` (coordinate rounding + jitter, Palam bounds, image URL validation, re-moderation trigger, and contact request rate limiting).
- **Phase 2 (Renter ↔ Owner ↔ Admin Loop):** Two-way inquiry replies with opt-in phone sharing, Account Profile modal, listing reporting, in-app Admin Moderation queue, optional `notify-inquiry` Edge Function template, and SQL migration `202612310002_inquiry_responses_moderation_reports.sql`.
- **Phase 3 (Discovery Polish, Decomposition, Tests & CI):** Shareable deep-link URLs + browser history, amenity/description search, sort selector, shortlist bookmarks, client-side WebP photo compression & cover reordering, decomposed `OwnerDashboard` + lazy-loaded dashboards, compressed WebP demo assets (~352 KB total, down from 3.2 MB), SVG favicon, Vitest unit/component test suite, and GitHub Actions CI.

When Supabase environment variables are unset, the application automatically runs in **Demo Mode** with six clearly labelled local sample listings. When configured, PalamNest connects to Supabase without silently falling back to demo data on database errors.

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
- `GET /api/config` reads `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` (with `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` fallback) from server-side `process.env` and never exposes `service_role` or `sb_secret_` keys.
- `GET /api/nearby?lat=...&lng=...&category=...` proxies and caches OpenStreetMap Overpass queries on a ~200m grid with fallback mirror support.

### Quality Checks & Production Build
```bash
npm run typecheck
npm run lint
npm test
npm run build
npm start
```
`npm run build` typechecks both frontend and server, outputs the frontend bundle to `dist/`, and bundles `server.ts` into `dist-server/server.mjs`. `npm start` runs with `NODE_ENV=production` serving security headers, `/api/config`, `/api/nearby`, and `dist/`.

### Hosting (Full-Stack Node / Static Hosts)
- **Full-stack Node host (Google AI Studio / Cloud Run):** Run `npm run build` then `npm start`, setting `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` as server environment variables.
- **Static host (Vercel):** Build command `npm run build`, output directory `dist`. Leave `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` unset for Demo Mode or configure the same Project URL and Publishable Key. On static-only hosts without `/api/nearby`, the client falls back directly to Overpass mirrors. Never commit secrets to Git.
