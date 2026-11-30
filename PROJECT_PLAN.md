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
- [x] Marker selection opens a property detail panel
- [x] List/map synchronized selection
- [x] Search and filters (rent range, BHK, type, furnishing, availability)
- [x] Demo records visibly labelled as sample data
- [x] Loading, empty and error states
- [x] Desktop split map/list layout and mobile Map/List switcher
- [x] Founder approval of the current minimalist visual design
- [ ] Smoke-test marker click, filters, reset/recenter, photo gallery and contact demo flow
- [ ] Review browser console and failed network requests
- [ ] Independent Claude code/security/UX review

### M2 — Backend and accounts <status>Schema and integration code present; live workflow testing next</status>
- [x] Supabase project configuration (`GET /api/config` + `@supabase/supabase-js` singleton client)
- [x] Profiles and fail-closed role verification (`renter`, `owner`, `admin` from `public.profiles`)
- [x] Email authentication and protected owner routes
- [x] Properties, `public_properties` view, and property image storage (`property-images` bucket)
- [x] Initial schema applied and verified
- [x] Incremental migration `202611300001_grant_property_id_owner_insert.sql` applied
- [x] Verified authenticated can INSERT `id` and `owner_id` columns
- [x] Verified authenticated cannot INSERT `status` or `created_at` columns
- [ ] End-to-end owner signup/login and profile verification
- [ ] Owner create/edit/availability/delete tests against live Supabase
- [ ] Property photo upload test against live Storage
- [ ] Admin publishing as `status = 'published'` and public map discovery test
- [ ] Renter contact request and RLS visibility test

**Database verification evidence (30 Nov 2026):** Founder shared SQL Editor output confirming `can_insert_id = true`, `can_insert_owner_id = true`, `can_insert_status = false`, and `can_insert_created_at = false` after applying the incremental grant migration. This verifies column privileges, not the complete RLS or UI workflows.

### M3 — Trust and locality
- [x] Persistent `contact_requests` workflow in Supabase Mode that does not reveal private phone by default
- [ ] Owner verification status and admin moderation UI
- [x] Nearby facilities from OpenStreetMap Overpass API
- [x] Approximate straight-line distance presentation
- [x] Availability confirmation timestamp
- [ ] Report listing and admin review
- [ ] Contact notifications and abuse/rate-limit protection

### M4 — Release
- [ ] Production build and smoke tests on the target hosting environment
- [ ] Supabase production configuration
- [ ] Node-compatible deployment and domain setup
- [ ] Privacy policy, terms, contact and reporting process
- [ ] Data retention, user deletion and backup/recovery process
- [ ] Seed only clearly labelled demo listings until real owners provide consent

## Backend design constraints
- Never expose Supabase secret/service-role keys in browser code, AI Studio prompts, or Git.
- Public discovery reads only the public-safe `public_properties` view.
- Public map pins use approximate coordinates, never exact home coordinates.
- Profiles and contact requests are private to their users.
- Owners can modify only their own listings; a listing must be published before appearing publicly.
- Owner-submitted listings default to pending; normal owners cannot set their own moderation status.
- Demo mode continues to work when Supabase environment variables are absent.
- A configured but failing Supabase backend must show an error; never silently fall back to sample listings.

## Acceptance criteria
- A user can browse without creating an account.
- Clicking a rental marker opens the correct property's details.
- Filters update both visible markers and property results.
- Only published listings appear in public discovery.
- Only an authenticated owner can modify their own listings.
- Database RLS, not just frontend hiding, rejects unauthorized access.
- Contact requests require authentication and are visible only to the renter and the property's owner.
- Public queries do not expose private contact details or precise home addresses.
- No secrets are committed to Git.

## Out of scope
Replace Me, paid property inspections, WhatsApp automation, AI calls, online rent/deposit payments, tenant background checks, and multi-city rollout.
