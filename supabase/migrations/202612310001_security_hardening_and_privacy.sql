-- PalamNest incremental migration: Phase 1 security hardening & location privacy
-- Safe to apply on existing databases after:
--   1. 202611290001_initial_schema.sql
--   2. 202611300001_grant_property_id_owner_insert.sql
-- Do NOT rerun 202611290001_initial_schema.sql.

begin;

-- 1. Moderation note column (not granted to authenticated INSERT/UPDATE)
alter table public.properties
  add column if not exists moderation_note text not null default '';

-- 2. Image URL validation helper (restricts stored images to property-images bucket URLs)
create or replace function public.are_valid_property_image_urls(urls text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    bool_and(
      u ~ '^https://[^[:space:]]+/storage/v1/object/public/property-images/[^[:space:]]+$'
      or u ~ '^http://(localhost|127\.0\.0\.1)(:[0-9]+)?/storage/v1/object/public/property-images/[^[:space:]]+$'
    ),
    true
  )
  from unnest(coalesce(urls, '{}'::text[])) as u;
$$;

-- 3. Bounds & array-length constraints (idempotent)
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'properties_palam_bounds_check'
  ) then
    alter table public.properties
      add constraint properties_palam_bounds_check
      check (
        approx_lat between 28.53 and 28.65
        and approx_lng between 77.02 and 77.15
      ) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'properties_image_urls_limit_check'
  ) then
    alter table public.properties
      add constraint properties_image_urls_limit_check
      check (cardinality(image_urls) <= 10) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'properties_amenities_limit_check'
  ) then
    alter table public.properties
      add constraint properties_amenities_limit_check
      check (cardinality(amenities) <= 25) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'properties_image_urls_valid_check'
  ) then
    alter table public.properties
      add constraint properties_image_urls_valid_check
      check (public.are_valid_property_image_urls(image_urls)) not valid;
  end if;
end $$;

-- 4. Deterministic coordinate rounding + jitter for public discovery (ADR-005)
-- Rounds to 3 decimals (~100m grid) and adds a deterministic per-listing offset in [-0.00045, +0.00045] (~±45m).
create or replace function public.obfuscate_public_coord(
  raw_coord double precision,
  seed uuid,
  salt text
)
returns double precision
language sql
immutable
set search_path = ''
as $$
  select round(
    (
      round(raw_coord::numeric, 3)::double precision
      + (
        (('x' || substr(md5(seed::text || ':' || salt), 1, 6))::bit(24)::int::double precision / 16777215.0)
        - 0.5
      ) * 0.0009
    )::numeric,
    5
  )::double precision;
$$;

-- Recreate public_properties view with obfuscated coordinates (no join to private profiles).
-- security_invoker ensures underlying RLS and grants remain active for anon and authenticated.
create or replace view public.public_properties
with (security_invoker = true)
as
select
  id,
  title,
  locality,
  landmark_hint,
  monthly_rent,
  security_deposit,
  bhk,
  property_type,
  furnishing,
  available,
  availability_confirmed_at,
  public.obfuscate_public_coord(approx_lat, id, 'lat') as approx_lat,
  public.obfuscate_public_coord(approx_lng, id, 'lng') as approx_lng,
  area_sq_ft,
  floor_label,
  preferred_tenants,
  amenities,
  description,
  image_urls
from public.properties
where status = 'published';

grant select on public.public_properties to anon, authenticated;

-- 5. Re-moderation trigger: content edits by non-admin owners reset status to 'pending'
-- Lightweight availability toggles (available / availability_confirmed_at) keep published status live.
create or replace function public.enforce_property_remoderation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid;
  caller_is_admin boolean := false;
  content_changed boolean;
begin
  caller_id := (select auth.uid());

  -- Allow SQL Editor / service_role maintenance operations
  if caller_id is null then
    return new;
  end if;

  select exists (
    select 1 from public.profiles p
    where p.id = caller_id
      and p.account_type = 'admin'
  ) into caller_is_admin;

  if caller_is_admin then
    return new;
  end if;

  content_changed := (
    new.title is distinct from old.title
    or new.description is distinct from old.description
    or new.locality is distinct from old.locality
    or new.landmark_hint is distinct from old.landmark_hint
    or new.monthly_rent is distinct from old.monthly_rent
    or new.security_deposit is distinct from old.security_deposit
    or new.bhk is distinct from old.bhk
    or new.property_type is distinct from old.property_type
    or new.furnishing is distinct from old.furnishing
    or new.approx_lat is distinct from old.approx_lat
    or new.approx_lng is distinct from old.approx_lng
    or new.area_sq_ft is distinct from old.area_sq_ft
    or new.floor_label is distinct from old.floor_label
    or new.preferred_tenants is distinct from old.preferred_tenants
    or new.amenities is distinct from old.amenities
    or new.image_urls is distinct from old.image_urls
  );

  if content_changed and old.status in ('published', 'rejected') then
    new.status := 'pending';
    new.moderation_note := '';
  end if;

  return new;
end;
$$;

drop trigger if exists properties_enforce_remoderation on public.properties;
create trigger properties_enforce_remoderation
before update on public.properties
for each row execute function public.enforce_property_remoderation();

-- 6. Contact request duplicate-pending protection and hourly rate limit
create unique index if not exists contact_requests_one_pending_per_listing_idx
  on public.contact_requests (listing_id, renter_id)
  where (status = 'pending');

create or replace function public.assign_contact_request_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  listing_owner uuid;
  recent_count integer;
begin
  if new.renter_id is distinct from (select auth.uid()) then
    raise exception 'Contact request must belong to the signed-in renter';
  end if;

  select count(*)
    into recent_count
    from public.contact_requests cr
   where cr.renter_id = new.renter_id
     and cr.created_at >= now() - interval '1 hour';

  if recent_count >= 5 then
    raise exception 'You have reached the hourly contact request limit (5 per hour). Please try again later.';
  end if;

  select p.owner_id
    into listing_owner
    from public.properties p
   where p.id = new.listing_id
     and p.status = 'published'
     and p.available = true;

  if listing_owner is null then
    raise exception 'This property is not currently accepting contact requests';
  end if;

  if listing_owner = new.renter_id then
    raise exception 'Owners cannot request contact for their own property';
  end if;

  new.owner_id := listing_owner;
  return new;
end;
$$;

-- Restrict trigger-only function execution
revoke all on function public.enforce_property_remoderation() from public, anon, authenticated;
revoke all on function public.assign_contact_request_owner() from public, anon, authenticated;

commit;
