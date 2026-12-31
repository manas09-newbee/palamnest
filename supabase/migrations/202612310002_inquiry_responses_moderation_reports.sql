-- PalamNest incremental migration: Phase 2 inquiries, moderation, reports & saved listings
-- Apply AFTER:
--   1. 202611290001_initial_schema.sql
--   2. 202611300001_grant_property_id_owner_insert.sql
--   3. 202612310001_security_hardening_and_privacy.sql

begin;

-- 1. Two-way inquiry responses on contact_requests
alter table public.contact_requests
  add column if not exists owner_reply text not null default '',
  add column if not exists owner_shared_phone text,
  add column if not exists responded_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'contact_requests_owner_reply_length_check'
  ) then
    alter table public.contact_requests
      add constraint contact_requests_owner_reply_length_check
      check (char_length(owner_reply) <= 1000);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'contact_requests_owner_shared_phone_length_check'
  ) then
    alter table public.contact_requests
      add constraint contact_requests_owner_shared_phone_length_check
      check (
        owner_shared_phone is null
        or char_length(owner_shared_phone) between 7 and 20
      );
  end if;
end $$;

grant update (status, owner_reply, owner_shared_phone, responded_at)
  on public.contact_requests to authenticated;

create or replace function public.contact_requests_set_responded_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status in ('responded', 'closed') and new.status is distinct from old.status then
    new.responded_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists contact_requests_responded_at_trigger on public.contact_requests;
create trigger contact_requests_responded_at_trigger
before update on public.contact_requests
for each row execute function public.contact_requests_set_responded_at();

revoke all on function public.contact_requests_set_responded_at() from public, anon, authenticated;

-- 2. Admin helper (SECURITY DEFINER so RLS checks do not recurse on profiles)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.profiles p
     where p.id = (select auth.uid())
       and p.account_type = 'admin'
  );
$$;

grant execute on function public.is_admin() to authenticated;

-- Allow verified admins to read all properties (including pending/rejected/archived)
drop policy if exists "Properties: admins can read all listings" on public.properties;
create policy "Properties: admins can read all listings"
  on public.properties
  for select
  to authenticated
  using (public.is_admin());

-- 3. Listing reports table
create table if not exists public.listing_reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.properties (id) on delete cascade,
  reporter_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  reason text not null
    check (reason in ('broker_or_spam', 'already_rented', 'incorrect_info', 'privacy_concern', 'other')),
  details text not null default '' check (char_length(details) <= 1000),
  status text not null default 'open'
    check (status in ('open', 'reviewed', 'dismissed')),
  created_at timestamptz not null default now()
);

create unique index if not exists listing_reports_one_open_per_user_idx
  on public.listing_reports (listing_id, reporter_id)
  where (status = 'open');

create index if not exists listing_reports_status_created_idx
  on public.listing_reports (status, created_at desc);

alter table public.listing_reports enable row level security;
revoke all on table public.listing_reports from anon, authenticated;

grant select on public.listing_reports to authenticated;
grant insert (listing_id, reason, details) on public.listing_reports to authenticated;

drop policy if exists "Listing reports: reporter can create" on public.listing_reports;
create policy "Listing reports: reporter can create"
  on public.listing_reports
  for insert
  to authenticated
  with check (
    reporter_id = (select auth.uid())
    and exists (
      select 1 from public.properties p
      where p.id = listing_id
        and p.status = 'published'
    )
  );

drop policy if exists "Listing reports: reporter or admin can read" on public.listing_reports;
create policy "Listing reports: reporter or admin can read"
  on public.listing_reports
  for select
  to authenticated
  using (
    reporter_id = (select auth.uid())
    or public.is_admin()
  );

-- 4. Saved listings (shortlist) table
create table if not exists public.saved_listings (
  user_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  listing_id uuid not null references public.properties (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

alter table public.saved_listings enable row level security;
revoke all on table public.saved_listings from anon, authenticated;

grant select, insert, delete on public.saved_listings to authenticated;

drop policy if exists "Saved listings: user manages own shortlist" on public.saved_listings;
create policy "Saved listings: user manages own shortlist"
  on public.saved_listings
  for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- 5. Admin moderation RPCs (server-side role verification)
create or replace function public.admin_moderate_property(
  p_property_id uuid,
  p_status text,
  p_note text default ''
)
returns public.properties
language plpgsql
security definer
set search_path = ''
as $$
declare
  updated_row public.properties;
begin
  if not public.is_admin() then
    raise exception 'Admin privileges required.';
  end if;

  if p_status not in ('pending', 'published', 'rejected', 'archived') then
    raise exception 'Invalid moderation status.';
  end if;

  update public.properties
     set status = p_status,
         moderation_note = coalesce(left(trim(p_note), 500), '')
   where id = p_property_id
   returning * into updated_row;

  if updated_row.id is null then
    raise exception 'Property not found.';
  end if;

  return updated_row;
end;
$$;

revoke all on function public.admin_moderate_property(uuid, text, text) from public, anon;
grant execute on function public.admin_moderate_property(uuid, text, text) to authenticated;

create or replace function public.admin_resolve_report(
  p_report_id uuid,
  p_status text
)
returns public.listing_reports
language plpgsql
security definer
set search_path = ''
as $$
declare
  updated_row public.listing_reports;
begin
  if not public.is_admin() then
    raise exception 'Admin privileges required.';
  end if;

  if p_status not in ('open', 'reviewed', 'dismissed') then
    raise exception 'Invalid report status.';
  end if;

  update public.listing_reports
     set status = p_status
   where id = p_report_id
   returning * into updated_row;

  if updated_row.id is null then
    raise exception 'Report not found.';
  end if;

  return updated_row;
end;
$$;

revoke all on function public.admin_resolve_report(uuid, text) from public, anon;
grant execute on function public.admin_resolve_report(uuid, text) to authenticated;

commit;
