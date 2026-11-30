-- PalamNest incremental migration: M2 integration fix 1
-- Grants authenticated users INSERT privileges on properties(id, owner_id) in
-- addition to all existing listing columns so client-generated UUIDs used for
-- property-images Storage paths can be persisted safely.
--
-- Security guarantees preserved:
-- - Existing RLS WITH CHECK requires owner_id = auth.uid() and profile.account_type in ('owner', 'admin').
-- - status, created_at, and updated_at remain excluded from INSERT/UPDATE column grants.
-- - No service_role privileges are granted.
--
-- Do NOT rerun 202611290001_initial_schema.sql; apply only this incremental file.

begin;

grant insert (
  id,
  owner_id,
  title,
  description,
  locality,
  landmark_hint,
  monthly_rent,
  security_deposit,
  bhk,
  property_type,
  furnishing,
  available,
  availability_confirmed_at,
  approx_lat,
  approx_lng,
  area_sq_ft,
  floor_label,
  preferred_tenants,
  amenities,
  image_urls
) on public.properties to authenticated;

commit;
