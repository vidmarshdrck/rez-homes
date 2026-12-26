-- REZ Homes preview: per-account rules for rez_rows (Supabase project "rez-homes"). Applied 26 Dec 2026, on Shadrick's OK.
-- Demo accounts and emails in rez_testers keep full access to the shared demo data. Everyone else:
--   * signed-out visitors read listings, reviews, pointsCfg and clock only;
--   * signed-in accounts also read users, tasks, certs, targets, views and visits, plus rows they made or that are about them;
--   * they change only rows they made or rows about them (an application's tenant and landlord, a notice's recipient...);
--   * they can't give themselves a role, unlock themselves or create someone else's account record;
--   * ID details (NRC or passport, addresses, referees) live in private "userkyc" rows that only the person and staff read;
--   * points, commissions, certificates, targets and settings are added by staff only.
-- Photos: any signed-in account can upload to the public rez-photos bucket; only the uploader can replace a photo.

alter table public.rez_rows add column if not exists owner_email text, add column if not exists parties text[] not null default '{}';
create index if not exists rez_rows_parties on public.rez_rows using gin (parties);

create or replace function public.rez_email() returns text language sql stable set search_path = '' as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) $$;
create or replace function public.rez_user_email(uid text) returns text language sql stable security definer set search_path = '' as $$
  select lower(r.data ->> 'email') from public.rez_rows r where r.collection = 'users' and r.id = uid limit 1 $$;
create or replace function public.rez_listing_owner_email(lid text) returns text language sql stable security definer set search_path = '' as $$
  select public.rez_user_email(r.data ->> 'owner') from public.rez_rows r where r.collection = 'listings' and r.id = lid limit 1 $$;
create or replace function public.rez_is_staff() returns boolean language sql stable security definer set search_path = '' as $$
  select public.rez_is_demo() or exists (
    select 1 from public.rez_rows r where r.collection = 'users' and lower(r.data ->> 'email') = public.rez_email()
      and public.rez_email() <> '' and (r.data ->> 'role' = 'admin' or coalesce(r.data -> 'roles', '[]'::jsonb) ? 'admin')) $$;

-- rez_guard() (BEFORE INSERT OR UPDATE): keeps owner_email fixed, protects role/roles/locked/agentId/email on account
-- records for non-staff, and fills parties from userId, tenant, tenantId, agentId, owner, reportedBy, applicant,
-- an application's tenantEmail and landlord, and the listing owner for apps, enquiries, occupants, boostOffers, payments, tasks.
-- See the migration "rez_account_rules" in the project for the full function body.

create policy "read public, own and shared rows" on public.rez_rows for select to anon, authenticated using (
  collection in ('listings', 'reviews', 'pointsCfg', 'clock')
  or (auth.role() = 'authenticated' and (
       collection in ('users', 'tasks', 'certs', 'targets', 'views', 'visits')
       or owner_email = public.rez_email() or public.rez_email() = any (parties) or public.rez_is_staff())));
create policy "add rows" on public.rez_rows for insert to authenticated with check (
  public.rez_is_staff() or collection not in ('pointsCfg', 'clock', 'targets', 'certs', 'points', 'commissions'));
create policy "change own or shared rows" on public.rez_rows for update to authenticated
  using (public.rez_is_staff() or owner_email = public.rez_email() or public.rez_email() = any (parties) or collection in ('views', 'visits', 'viewlog'))
  with check (public.rez_is_staff() or owner_email = public.rez_email() or public.rez_email() = any (parties) or collection in ('views', 'visits', 'viewlog'));
create policy "remove own rows" on public.rez_rows for delete to authenticated
  using (public.rez_is_staff() or owner_email = public.rez_email());
