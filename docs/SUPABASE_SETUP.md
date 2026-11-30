# PalamNest Supabase Setup & Integration Guide

This document describes how PalamNest connects to Supabase in Milestone M2 while preserving Demo Mode when credentials are not configured.

## 1. Environment Variables & Google AI Studio Secrets

PalamNest reads Supabase configuration server-side in `server.ts` via `GET /api/config`, so Google AI Studio Secrets (`process.env`) are supported without exposing secret keys or committing credentials.

### Standardized Environment Variable Names (Vite + Server)
Reuse the same two Supabase-issued values (Project URL and Publishable Key) across both runtime contexts:
- **Server-side (AI Studio Secrets / `server.ts`):** `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`
- **Vite client-side (static builds):** `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`

### Security Guardrails
- `GET /api/config` never logs or prints credential values.
- `GET /api/config` rejects keys starting with `sb_secret_` or JWT tokens with `"role": "service_role"` and refuses to send them to the browser.
- If no credentials are configured, `GET /api/config` returns `{ configured: false, mode: "demo" }` and the app automatically runs in **Demo Mode** with the 6 clearly labelled sample listings.
- If credentials are configured and a database request fails, the app displays the real error and **never** silently substitutes fake demo properties.

## 2. Database Schema & Incremental Migration

The initial migration (`supabase/migrations/202611290001_initial_schema.sql`) and incremental fix migration (`supabase/migrations/202611300001_grant_property_id_owner_insert.sql`) provide:
- **`public.profiles`**: Populated by an `auth.users` signup trigger using `full_name` and `account_type` (`renter` or `owner`; public admin signup is blocked). Client role checks fail closed when `public.profiles` cannot be verified.
- **`public.properties`**: Owner-managed listings. Allowed `status` values are `'pending'`, `'published'`, `'rejected'`, and `'archived'`. New rows receive `status = 'pending'` automatically from the database; normal owners cannot set `status`.
- **`202611300001_grant_property_id_owner_insert.sql`**: Incremental migration adding `id` and `owner_id` to `authenticated` `INSERT` column grants on `public.properties` (while preserving RLS `owner_id = auth.uid()` and owner/admin profile checks). **Do not rerun `202611290001_initial_schema.sql`**; apply only this incremental migration on existing databases.
- **`public.public_properties`**: `security_invoker` view exposing only rows where `status = 'published'`, without private owner phone numbers or exact house coordinates.
- **`public.contact_requests`**: Authenticated renter enquiries inserting `listing_id`, `renter_name`, `move_in_window`, `household_type`, and `message`. A database trigger populates `renter_id` and `owner_id`. RLS restricts visibility strictly to the renter and property owner.

## 3. Storage Bucket (`property-images`)

- **Allowed formats:** JPG, JPEG, PNG, WebP (`image/jpeg`, `image/png`, `image/webp`)
- **Maximum size:** 5 MB per image
- **Object path format:** `<auth-user-id>/<property-id>/<unique-file-name>`
- Resulting public URLs are stored in `properties.image_urls`.

## 4. Publishing Pending Listings

1. An owner signs up (`Owner`), logs in, opens **Owner Dashboard**, uploads photographs, picks approximate Palam coordinates, and submits the property.
2. The listing enters `public.properties` with `status = 'pending'`.
3. In the Supabase Dashboard Table Editor (or SQL Editor), an administrator sets `status = 'published'` (`UPDATE public.properties SET status = 'published' WHERE id = '...';`). Do **not** use `'approved'`; the database constraint accepts `'pending'`, `'published'`, `'rejected'`, and `'archived'`.
4. Only listings with `status = 'published'` appear on the public PalamNest map via `public.public_properties` (the Owner Dashboard displays `published` listings as **Approved & live on map**).

