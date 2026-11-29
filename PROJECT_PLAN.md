# PalamNest MVP Plan

## Product outcome
A person unfamiliar with Palam can open PalamNest on a phone, explore rental listings on a map, understand nearby everyday facilities, and make a safe contact request to the owner.

## Milestone status

### M0 — Repository foundation <status>Complete</status>
- [x] Confirm repository ownership, default branch and permissions
- [x] Add project documentation
- [x] Establish app scaffold and development scripts
- [x] Add lint/typecheck/build scripts

### M1 — Discovery experience <status>Founder-approved preview</status>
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
- [ ] Formal QA is deferred by product-owner decision; do not block backend integration on the separate QA milestone.

### M2 — Backend and accounts <status>In progress — schema prepared, Supabase project not yet connected</status>
- [x] Draft initial Supabase migration with profiles, properties, public-safe view, contact requests, storage bucket and RLS policies
- [x] Document Supabase project setup, credential handling and admin bootstrap
- [ ] Create PalamNest Supabase project and apply migration
- [ ] Add Supabase JS client using the publishable key
- [ ] Implement email sign-up/sign-in/sign-out and profile loading
- [ ] Keep public property browsing available without login
- [ ] Read published listings from `public_properties`
- [ ] Require renter authentication before persistent contact requests
- [ ] Add owner dashboard and owner-only property create/edit/delete/availability controls
- [ ] Upload property photos to the owner-scoped Storage folder
- [ ] Verify RLS behaviour for anon, renter, owner and admin roles

### M3 — Trust and locality
- [ ] Owner verification status and moderation UI
- [ ] Nearby facilities from an openly licensed provider
- [ ] Show approximate straight-line distance; distinguish it from walking/driving route distance
- [ ] Availability confirmation timestamp
- [ ] Report listing and admin review
- [ ] Contact notifications and abuse/rate-limit protection

### M4 — Release
- [ ] Production build and smoke tests
- [ ] Supabase production configuration
- [ ] Vercel deployment and domain setup
- [ ] Privacy policy, terms, contact and reporting process
- [ ] Data retention, user deletion and backup/recovery process
- [ ] Seed only clearly labelled demo listings until real owners provide consent

## Backend design constraints
- Do not expose Supabase secret/service-role keys in a browser, AI Studio prompt, or Git.
- Public discovery reads only the public-safe `public_properties` view.
- Public map pins use approximate coordinates, never exact home coordinates.
- Profiles and contact requests are private to their users.
- Owners can modify only their own listings; a listing must be approved/published before appearing publicly.
- Owner-submitted listings default to `pending`; normal owners cannot set their own moderation status.
- Demo mode continues to work when Supabase environment variables are absent.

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
