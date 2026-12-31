# PalamNest MVP Plan

## Product outcome
A person unfamiliar with Palam can open PalamNest on a phone, explore rental listings on a map, understand nearby everyday facilities, and make a safe contact request to the owner.

## Milestone status

### M0 — Repository foundation <status>Complete</status>
- [x] Confirm repository ownership, default branch and permissions
- [x] Add project documentation
- [x] Establish app scaffold and development scripts
- [x] Add lint/typecheck/test/build scripts and GitHub Actions CI
- [x] Standardize lockfile (`package-lock.json`) and server bundle (`dist-server/server.mjs`)

### M1 — Discovery experience <status>Implemented & locally verified</status>
- [x] Responsive application shell, SVG favicon, and PalamNest branding
- [x] Map centred on Palam, Delhi with overlap separation for coincident pins
- [x] Rental markers with safe DOM rendering (XSS-hardened) and persistent hover/select state
- [x] Marker selection opens a property detail panel with fullscreen photo lightbox & share button
- [x] List/map synchronized selection and browser Back/Forward deep-link URLs
- [x] Search (locality, description, amenities), filters (rent, BHK, type, furnishing, availability, saved shortlist), and sorting
- [x] Demo records visibly labelled as sample data with dynamically loaded compressed WebP assets (~352 KB)
- [x] Loading, empty, staleness, and error states with honest null placeholders
- [x] Desktop split map/list layout, mobile Map/List switcher, and mobile navigation menu
- [x] Founder approval of the minimalist visual design (ADR-009)
- [x] Vitest unit & component tests for core helpers, server guards, and discovery flows
- [x] Local production server + browser smoke checks

### M2 — Backend and accounts <status>Code & migrations complete; live Supabase migration & E2E checks next</status>
- [x] Supabase project configuration (`GET /api/config` + `@supabase/supabase-js` singleton client)
- [x] Profiles, Account Profile modal (private phone), and fail-closed role verification
- [x] Email authentication, password reset, resend confirmation, and protected owner/admin routes
- [x] Properties, `public_properties` view with deterministic coordinate rounding/jitter, and Storage uploads with client-side WebP compression & staged deletions
- [x] Initial schema & `202611300001_grant_property_id_owner_insert.sql` applied and verified
- [x] Incremental migration `202612310001_security_hardening_and_privacy.sql` written (ready to apply in Supabase)
- [x] Incremental migration `202612310002_inquiry_responses_moderation_reports.sql` written (ready to apply in Supabase)
- [ ] Apply `202612310001` and `202612310002` migrations in live Supabase SQL Editor
- [ ] End-to-end owner signup/login and profile verification against live Supabase
- [ ] Owner create/edit/availability/delete tests against live Supabase
- [ ] Property photo upload & cover-reordering test against live Storage
- [ ] Admin publishing via in-app Admin Queue and public map discovery test
- [ ] Renter contact request, owner reply, report, and RLS verification tests

**Database verification evidence (30 Nov 2026):** Founder shared SQL Editor output confirming `can_insert_id = true`, `can_insert_owner_id = true`, `can_insert_status = false`, and `can_insert_created_at = false` after applying `202611300001_grant_property_id_owner_insert.sql`.

### M3 — Trust and locality
- [x] Two-way `contact_requests` workflow with owner replies and opt-in phone sharing
- [x] In-app Admin Moderation queue (`admin_moderate_property` and `admin_resolve_report` RPCs)
- [x] Listing reporting workflow (`ReportListingModal` + `listing_reports` table)
- [x] Saved homes / shortlist (`localStorage` for guests + `saved_listings` table for signed-in users)
- [x] Cached `/api/nearby` OpenStreetMap Overpass proxy with fallback mirror and abort handling
- [x] Approximate straight-line distance presentation and clickable facility focus pins
- [x] Availability confirmation timestamp and >30-day staleness badge
- [x] Rate limiting (5 requests/hour) and single pending request index in `202612310001`
- [x] Optional email notification Edge Function template (`supabase/functions/notify-inquiry`)
- [ ] Deploy `notify-inquiry` Edge Function and wire Supabase Database Webhook
- [ ] Live owner identity verification workflow (future trust tier)

### M4 — Release
- [x] Production build (`dist/` + `dist-server/server.mjs`), CSP/security headers, and smoke tests
- [ ] Supabase production configuration & non-OSM production tile provider (ADR-003)
- [ ] Node-compatible deployment and custom domain setup
- [ ] Privacy policy, terms, contact and reporting SLA
- [ ] Data retention, user deletion and backup/recovery process
- [ ] Seed only clearly labelled demo listings until real owners provide consent

## Backend design constraints
- Never expose Supabase secret/service-role keys in browser code, AI Studio prompts, or Git.
- Public discovery reads only the public-safe `public_properties` view with obfuscated coordinates.
- Profiles and contact requests are private to their users.
- Owners can modify only their own listings; content edits reset `status` to `'pending'` while availability toggles stay published.
- Demo mode continues to work when Supabase environment variables are absent.
- A configured but failing Supabase backend must show an error; never silently fall back to sample listings.

## Out of scope
Paid property inspections, WhatsApp automation, AI calls, online rent/deposit payments, tenant background checks, and multi-city rollout.
