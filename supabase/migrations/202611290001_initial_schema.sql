-- PalamNest initial backend schema
-- Apply once in Supabase SQL Editor or with Supabase CLI migrations.
-- Public property coordinates are approximate locality-level pins, never exact home coordinates.

begin;

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text,
  account_type text not null default 'renter'
    check (account_type in ('renter', 'owner', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (full_name, phone) on table public.profiles to authenticated;

create policy "Profiles: users can read their own profile"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Profiles: users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Create a private profile row for each new auth user.
-- User metadata may choose renter or owner; it can never create an admin.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  chosen_type text;
begin
  chosen_type := case
    when new.raw_user_meta_data ->> 'account_type' = 'owner' then 'owner'
    else 'renter'
  end;

  insert into public.profiles (id, full_name, account_type)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    chosen_type
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
after insert on auth.users
for each row execute function public.handle_new_auth_user();

-- ---------------------------------------------------------------------------
-- Properties
-- ---------------------------------------------------------------------------

create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 5 and 140),
  description text not null default '',
  locality text not null,
  landmark_hint text not null default '',
  monthly_rent integer not null check (monthly_rent > 0),
  security_deposit integer not null default 0 check (security_deposit >= 0),
  bhk text not null check (bhk in ('1 RK', '1 BHK', '2 BHK', '3 BHK')),
  property_type text not null
    check (property_type in ('Builder Floor', 'Independent Floor', 'Apartment', 'PG / Room')),
  furnishing text not null
    check (furnishing in ('Furnished', 'Semi-Furnished', 'Unfurnished')),
  available boolean not null default true,
  availability_confirmed_at timestamptz,
  -- These are intentionally approximate public pins.
  approx_lat double precision not null check (approx_lat between -90 and 90),
  approx_lng double precision not null check (approx_lng between -180 and 180),
  area_sq_ft integer check (area_sq_ft is null or area_sq_ft > 0),
  floor_label text not null default '',
  preferred_tenants text not null default '',
  amenities text[] not null default '{}',
  image_urls text[] not null default '{}',
  status text not null default 'pending'
    check (status in ('pending', 'published', 'rejected', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists properties_owner_id_idx on public.properties (owner_id);
create index if not exists properties_public_search_idx
  on public.properties (status, available, monthly_rent);
create index if not exists properties_locality_idx on public.properties (locality);

alter table public.properties enable row level security;

revoke all on table public.properties from anon, authenticated;

-- Public visitors can read only safe listing columns through a security-invoker view.
grant select (
  id, title, description, locality, landmark_hint, monthly_rent,
  security_deposit, bhk, property_type, furnishing, available,
  availability_confirmed_at, approx_lat, approx_lng, area_sq_ft,
  floor_label, preferred_tenants, amenities, image_urls, status,
  created_at, updated_at
) on public.properties to anon;

-- Authenticated owners can see their own drafts and the public listing fields.
grant select on public.properties to authenticated;

grant insert (
  title, description, locality, landmark_hint, monthly_rent,
  security_deposit, bhk, property_type, furnishing, available,
  availability_confirmed_at, approx_lat, approx_lng, area_sq_ft,
  floor_label, preferred_tenants, amenities, image_urls
) on public.properties to authenticated;

grant update (
  title, description, locality, landmark_hint, monthly_rent,
  security_deposit, bhk, property_type, furnishing, available,
  availability_confirmed_at, approx_lat, approx_lng, area_sq_ft,
  floor_label, preferred_tenants, amenities, image_urls
) on public.properties to authenticated;

grant delete on public.properties to authenticated;

create policy "Properties: published listings are public; owners see their own"
  on public.properties
  for select
  to anon, authenticated
  using (
    status = 'published'
    or owner_id = (select auth.uid())
  );

create policy "Properties: owner creates their own listing"
  on public.properties
  for insert
  to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.profiles profile
      where profile.id = (select auth.uid())
        and profile.account_type in ('owner', 'admin')
    )
  );

create policy "Properties: owner updates their own listing"
  on public.properties
  for update
  to authenticated
  using (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.profiles profile
      where profile.id = (select auth.uid())
        and profile.account_type in ('owner', 'admin')
    )
  )
  with check (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.profiles profile
      where profile.id = (select auth.uid())
        and profile.account_type in ('owner', 'admin')
    )
  );

create policy "Properties: owner deletes their own listing"
  on public.properties
  for delete
  to authenticated
  using (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.profiles profile
      where profile.id = (select auth.uid())
        and profile.account_type in ('owner', 'admin')
    )
  );

create trigger properties_set_updated_at
before update on public.properties
for each row execute function public.set_updated_at();

-- This view exposes no owner ID, contact details, moderation note, or exact address.
-- security_invoker is essential: underlying table grants and RLS still apply.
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
  approx_lat,
  approx_lng,
  area_sq_ft,
  floor_label,
  preferred_tenants,
  amenities,
  description,
  image_urls
from public.properties
where status = 'published';

grant select on public.public_properties to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Contact requests
-- ---------------------------------------------------------------------------

create table if not exists public.contact_requests (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.properties (id) on delete cascade,
  renter_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  renter_name text not null check (char_length(renter_name) between 1 and 100),
  move_in_window text not null,
  household_type text not null,
  message text not null check (char_length(message) between 1 and 2000),
  status text not null default 'pending'
    check (status in ('pending', 'responded', 'closed')),
  created_at timestamptz not null default now()
);

create index if not exists contact_requests_renter_id_idx
  on public.contact_requests (renter_id, created_at desc);
create index if not exists contact_requests_owner_id_idx
  on public.contact_requests (owner_id, created_at desc);

alter table public.contact_requests enable row level security;
revoke all on table public.contact_requests from anon, authenticated;

grant select on public.contact_requests to authenticated;
grant insert (listing_id, renter_name, move_in_window, household_type, message)
  on public.contact_requests to authenticated;
grant update (status) on public.contact_requests to authenticated;

-- Derive owner_id from the selected listing; never trust an owner_id supplied by a client.
create or replace function public.assign_contact_request_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  listing_owner uuid;
begin
  if new.renter_id is distinct from (select auth.uid()) then
    raise exception 'Contact request must belong to the signed-in renter';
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

create trigger contact_requests_assign_owner
before insert on public.contact_requests
for each row execute function public.assign_contact_request_owner();

create policy "Contact requests: renter and property owner can read"
  on public.contact_requests
  for select
  to authenticated
  using (
    renter_id = (select auth.uid())
    or owner_id = (select auth.uid())
  );

create policy "Contact requests: signed-in renter can create"
  on public.contact_requests
  for insert
  to authenticated
  with check (
    renter_id = (select auth.uid())
    and owner_id is not null
  );

create policy "Contact requests: property owner can update status"
  on public.contact_requests
  for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and status in ('responded', 'closed')
  );

-- ---------------------------------------------------------------------------
-- Property photo storage
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'property-images',
  'property-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public bucket downloads are public by design; writes remain owner-folder scoped.
create policy "Property images: owner uploads to own folder"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'property-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.profiles profile
      where profile.id = (select auth.uid())
        and profile.account_type in ('owner', 'admin')
    )
  );

create policy "Property images: owner updates own files"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'property-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.profiles profile
      where profile.id = (select auth.uid())
        and profile.account_type in ('owner', 'admin')
    )
  )
  with check (
    bucket_id = 'property-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.profiles profile
      where profile.id = (select auth.uid())
        and profile.account_type in ('owner', 'admin')
    )
  );

create policy "Property images: owner deletes own files"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'property-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.profiles profile
      where profile.id = (select auth.uid())
        and profile.account_type in ('owner', 'admin')
    )
  );

-- Trigger-only functions should not be callable through the public Data API.
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.handle_new_auth_user() from public, anon, authenticated;
revoke all on function public.assign_contact_request_owner() from public, anon, authenticated;

commit;
