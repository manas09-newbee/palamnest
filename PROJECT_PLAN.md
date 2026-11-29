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
- [ ] Run and record `npm run typecheck`, `npm run lint`, and `npm run build`
- [ ] Smoke-test marker click, filters, reset/recenter, photo gallery and contact demo flow
- [ ] Review browser console and failed network requests
- [ ] Independent Claude code/security/UX review

**Visual approval:** Founder approved the existing minimalist navy/white layout and desktop/mobile composition on 29 November 2026. Founder-provided Google AI Studio screenshots show OpenStreetMap tiles and rental price pins rendering. This is visual evidence from the preview, not a substitute for automated build checks or device/browser testing.

### M2 — Backend and accounts
- [ ] Supabase project configuration
- [ ] Profiles and role model (renter, owner, admin)
- [ ] Email authentication and protected owner routes
- [ ] Properties and property image storage
- [ ] RLS policies and authorization tests
- [ ] Owner can create, edit, mark unavailable and delete own listing
- [ ] Server-side validation and safe image upload constraints

### M3 — Trust and locality
- [ ] Persistent contact request workflow that does not reveal private phone by default
- [ ] Owner verification status and moderation tools
- [ ] Nearby facilities from an openly licensed provider
- [ ] Show approximate straight-line distance; distinguish it from walking/driving route distance
- [ ] Availability confirmation timestamp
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
