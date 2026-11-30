# PalamNest MVP Plan

## Product outcome
A person unfamiliar with Palam can open PalamNest on a phone, explore rental listings on a map, understand nearby everyday facilities, and make a safe contact request to the owner.

## Milestone status

### M0 — Repository foundation <status>Complete</status>
- [x] Confirm repository ownership, default branch and permissions
- [x] Add project documentation
- [x] Establish app scaffold and development scripts
- [x] Add lint/typecheck/build scripts

### M1 — Discovery experience <status>Frontend implemented; verification in progress</status>
- [x] Responsive application shell and PalamNest branding
- [x] Map centred on Palam, Delhi
- [x] Rental markers that show monthly rent
- [x] Marker selection opens a property detail panel (implemented in component)
- [x] List/map synchronized selection
- [x] Search and filters (rent range, BHK, type, furnishing, availability)
- [x] Demo records visibly labelled as sample data
- [x] Loading, empty and error states
- [x] Desktop split map/list layout and mobile Map/List switcher
- [x] Run `npm run typecheck`, `npm run lint`, and `npm run build`
- [ ] Smoke-test marker click, filters, reset/recenter, photo gallery and contact demo flow
- [ ] Review browser console and failed network requests
- [ ] Independent Claude code/security/UX review

**Visual approval:** Founder approved the existing minimalist navy/white layout and desktop/mobile composition on 29 November 2026. Founder-provided Google AI Studio screenshots show OpenStreetMap tiles and rental price pins rendering. This is visual evidence from the preview, not a substitute for automated build checks or device/browser testing.

### M2 — Backend and accounts <status>Code implemented; live Supabase verification pending</status>
- [x] Supabase project configuration (`GET /api/config` + `@supabase/supabase-js` singleton client)
- [x] Profiles and fail-closed role verification (`renter`, `owner`, `admin` from `public.profiles`)
- [x] Email authentication and protected owner routes
- [x] Properties, `public_properties` view, and property image storage (`property-images` bucket)
- [x] Incremental migration `202611300001_grant_property_id_owner_insert.sql` for owner-scoped `id`/`owner_id` inserts
- [ ] Apply incremental migration and run live RLS/authorization & end-to-end CRUD tests against Supabase
- [x] Owner can create, edit, mark unavailable and delete own listing in Owner Dashboard
- [x] Client & database-constrained validation and safe image upload constraints (JPG/PNG/WebP, 5 MB max)

### M3 — Trust and locality
- [x] Persistent `contact_requests` workflow in Supabase Mode that does not reveal private phone by default
- [ ] Owner verification status and admin moderation UI
- [x] Nearby facilities from OpenStreetMap Overpass API (`osmFacilities.ts`)
- [x] Show approximate straight-line distance; distinguish it from walking/driving route distance
- [x] Availability confirmation timestamp
- [ ] Report listing and admin review

### M4 — Release
- [ ] Mobile and accessibility checks
- [ ] Production build and smoke tests
- [ ] Supabase production configuration
- [ ] Vercel deployment and domain setup
- [ ] Privacy policy, terms, contact and reporting process
- [ ] Seed only clearly labelled demo listings until real owners provide consent

## Acceptance criteria
- A user can browse without creating an account.
- Clicking a rental marker opens the correct property's details.
- Filters update both visible markers and property results.
- Map controls remain usable on mobile screens.
- No demo listing is represented as a verified real property.
- Only an authenticated owner can modify their own listings.
- Database RLS, not just frontend hiding, rejects unauthorized access.
- Public queries do not expose private contact details or precise home address by default.
- Application passes typecheck, lint and production build.
- No secrets are committed to Git.

## Out of scope
Replace Me, paid property inspections, messaging automation, AI calls, online rent/deposit payments, tenant background checks, and multi-city rollout.
