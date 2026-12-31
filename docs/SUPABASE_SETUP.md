# PalamNest Supabase Setup & Integration Guide

This document describes how PalamNest connects to Supabase while preserving Demo Mode when credentials are not configured.

## 1. Environment Variables & Google AI Studio Secrets

PalamNest reads Supabase configuration server-side in `server.ts` via `GET /api/config`, so Google AI Studio Secrets (`process.env`) are supported without exposing secret keys or committing credentials.

### Standardized Environment Variable Names (Vite + Server)
Reuse the same two Supabase-issued values (Project URL and Publishable Key) across both runtime contexts:
- **Server-side (AI Studio Secrets / `server.ts`):** `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`
- **Vite client-side (static builds):** `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`

### Security Guardrails
- `GET /api/config` never logs or prints credential values.
- `GET /api/config` rejects keys starting with `sb_secret_` or JWT tokens with `"role": "service_role"` and refuses to send them to the browser.
- Production responses include `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`.
- If no credentials are configured, `GET /api/config` returns `{ configured: false, mode: "demo" }` and the app automatically runs in **Demo Mode** with the six clearly labelled sample listings.
- If credentials are configured and a database request fails, the app displays the real error and **never** silently substitutes fake demo properties.

## 2. Database Schema & Incremental Migrations

Apply migrations in order. **Do NOT rerun `202611290001_initial_schema.sql`** on an existing database.

1. **`202611290001_initial_schema.sql`** (already applied): Creates `profiles`, `properties`, `public_properties` (`security_invoker`), `contact_requests`, and `property-images` bucket/policies.
2. **`202611300001_grant_property_id_owner_insert.sql`** (already applied): Grants authenticated `INSERT` on `properties(id, owner_id)` so client-generated UUIDs work with Storage upload paths.
3. **`202612310001_security_hardening_and_privacy.sql`** (incremental, idempotent):
   - Adds `properties.moderation_note` (excluded from authenticated grants).
   - Adds Palam bounds (`28.53–28.65`, `77.02–77.15`), `image_urls <= 10`, `amenities <= 25`, and `property-images` URL validation checks (`NOT VALID` so existing rows never block migration).
   - Recreates `public.public_properties` with deterministic ~100m rounding + ±45m jitter (`obfuscate_public_coord`) for ADR-005 location privacy.
   - Adds `properties_enforce_remoderation` trigger: content edits by non-admin owners reset `'published'`/`'rejected'` listings to `'pending'`, while pure `available`/`availability_confirmed_at` toggles stay published.
   - Adds partial unique index limiting renters to one `pending` request per listing and enforces a 5 requests/hour rate limit in `assign_contact_request_owner()`.
4. **`202612310002_inquiry_responses_moderation_reports.sql`** (incremental, idempotent):
   - Adds `owner_reply`, `owner_shared_phone`, and `responded_at` trigger to `public.contact_requests` and grants owners `UPDATE` on those columns.
   - Adds `public.is_admin()` helper and admin `SELECT` policies.
   - Creates `public.listing_reports` and `public.saved_listings` with RLS.
   - Adds `SECURITY DEFINER` RPCs `admin_moderate_property(uuid, text, text)` and `admin_resolve_report(uuid, text)` verifying `public.is_admin()` server-side.

## 3. Storage Bucket (`property-images`)

- **Allowed formats:** JPG, JPEG, PNG, WebP (`image/jpeg`, `image/png`, `image/webp`)
- **Maximum size:** 5 MB per image (the uploader auto-compresses photos client-side to WebP before upload)
- **Object path format:** `<auth-user-id>/<property-id>/<unique-file-name>`
- Up to 10 images per listing; the first image is used as the cover. Removed images are deleted from Storage only after saving changes.

## 4. Publishing & Moderating Listings

1. An owner signs up (`Owner`), logs in, opens **Owner Dashboard**, uploads photographs, picks approximate Palam coordinates, and submits the property (`status = 'pending'`).
2. An administrator (set via SQL Editor: `UPDATE public.profiles SET account_type = 'admin' WHERE id = '<user-id>';`) opens **Admin Queue** inside PalamNest to **Publish**, **Reject** (with a moderation note shown to the owner), or **Archive** listings, and resolve renter **Reports**.
3. Only listings with `status = 'published'` appear on the public PalamNest map via `public.public_properties`.

## 5. Optional Inquiry Email Notifications (`notify-inquiry`)

`supabase/functions/notify-inquiry/index.ts` is an optional Edge Function template for sending email alerts via Resend when a new `contact_requests` row is inserted or an owner marks a request `'responded'`.

To enable it:
1. Deploy with Supabase CLI: `supabase functions deploy notify-inquiry`
2. Set Edge Function secrets (never commit values): `RESEND_API_KEY`, `NOTIFY_FROM_EMAIL`, and optional `NOTIFY_WEBHOOK_SECRET`.
3. Configure Supabase Database Webhooks on `public.contact_requests` (`INSERT` and `UPDATE`) pointing to the function URL with header `x-webhook-secret`.
