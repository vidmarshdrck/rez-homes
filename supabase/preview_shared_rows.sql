-- REZ Homes preview: shared database (Supabase project "rez-homes", ref vqqiphmgwuktbmhnxyxc). Applied 23 Dec 2026.
-- One row per record. collection says what kind: users, listings, apps (applications), reviews, notifs, tasks and so on.
-- Only the four demo accounts (admin/tenant/landlord/agent @demo.rezhomes) can read or change rows.
-- Before launch: replace with the per-table schema in schema_v7_draft.sql and per-user rules.
create table public.rez_rows (
  collection text not null, id text not null, pos integer not null default 0, data jsonb not null,
  updated_at timestamptz not null default now(), updated_by text default (auth.jwt() ->> 'email'),
  primary key (collection, id));
create or replace function public.rez_touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); new.updated_by := coalesce(auth.jwt() ->> 'email', new.updated_by); return new; end $$;
create trigger rez_rows_touch before insert or update on public.rez_rows for each row execute function public.rez_touch();
create or replace function public.rez_is_demo() returns boolean language sql stable set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'email', '') in ('admin@demo.rezhomes','tenant@demo.rezhomes','landlord@demo.rezhomes','agent@demo.rezhomes') $$;
alter table public.rez_rows enable row level security;
create policy "demo accounts read" on public.rez_rows for select to authenticated using (public.rez_is_demo());
create policy "demo accounts add" on public.rez_rows for insert to authenticated with check (public.rez_is_demo());
create policy "demo accounts change" on public.rez_rows for update to authenticated using (public.rez_is_demo()) with check (public.rez_is_demo());
create policy "demo accounts remove" on public.rez_rows for delete to authenticated using (public.rez_is_demo());
-- Read-friendly views for the Supabase table editor: rez_users, rez_listings, rez_applications, rez_reviews (security_invoker).
