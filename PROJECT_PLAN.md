# PalamNest MVP Plan

## Product outcome
A person unfamiliar with Palam can open PalamNest on a phone, explore available rental listings on a map, understand nearby everyday facilities, and make a safe contact request to the owner.

## Milestones

### M0 — Repository foundation
- [x] Confirm repository ownership, default branch and permissions
- [ ] Add project documentation
- [ ] Establish app scaffold and development scripts
- [ ] Add lint/typecheck/build checks

### M1 — Discovery experience
- [ ] Responsive application shell and PalamNest branding
- [ ] Map centred on Palam, Delhi
- [ ] Rental markers that show monthly rent
- [ ] Marker selection opens a property detail panel
- [ ] List/map synchronized selection
- [ ] Search and filters (rent range, BHK, type, furnishing, availability)
- [ ] Demo records visibly labelled as sample data
- [ ] Empty, loading and error states

### M2 — Backend and accounts
- [ ] Supabase project configuration
- [ ] Profiles and role model (renter, owner, admin)
- [ ] Email authentication and protected owner routes
- [ ] Properties and property image storage
- [ ] RLS policies and authorization tests
- [ ] Owner can create, edit, mark unavailable and delete own listing
- [ ] Server-side validation and safe image upload constraints

### M3 — Trust and locality
- [ ] Contact request workflow that does not reveal private phone by default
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
