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

## 2. Database Schema Expectations

The SQL migration (`supabase/migrations/202611290001_initial_schema.sql`) provides:
- **`public.profiles`**: Populated by an `auth.users` signup trigger using `full_name` and `account_type` (`renter` or `owner`; public admin signup is blocked).
- **`public.properties`**: Owner-managed listings. New rows receive `pending` approval status automatically from the database; normal owners cannot publish their own listings.
- **`public.public_properties`**: Public discovery view exposing only approved listings without private owner phone numbers or exact house coordinates.
- **`public.contact_requests`**: Authenticated renter enquiries inserting `listing_id`, `renter_name`, `move_in_window`, `household_type`, and `message`. A database trigger populates `renter_id` and `owner_id`. RLS restricts visibility strictly to the renter and property owner.

## 3. Storage Bucket (`property-images`)

- **Allowed formats:** JPG, JPEG, PNG, WebP (`image/jpeg`, `image/png`, `image/webp`)
- **Maximum size:** 5 MB per image
- **Object path format:** `<auth-user-id>/<property-id>/<unique-file-name>`
- Resulting public URLs are stored in `properties.image_urls`.

## 4. Approving Pending Listings

1. An owner signs up (`Owner`), logs in, opens **Owner Dashboard**, uploads photographs, picks approximate Palam coordinates, and submits the property.
2. The listing enters `properties` with `pending` status.
3. In the Supabase Dashboard Table Editor, an administrator updates the listing status to `approved`.
4. Approved properties immediately appear on the public PalamNest map via `public.public_properties`.
