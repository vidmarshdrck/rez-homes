-- REZ Homes database: first draft (v7, 21 December 2026)
-- DRAFT ONLY. Not applied to any database. Written for Supabase (Postgres 15+, Supabase Auth, Storage).
-- It mirrors what the v7 preview site does today in the browser (data.js), so data.js can later be swapped
-- for the Supabase client table by table.
--
-- Roles: everyone who signs up is a tenant. A tenant can apply to become a landlord and/or an agent.
-- Admins run REZ. A person can hold several roles at once (user_roles).
-- Money: payments are recorded by REZ staff after mobile money arrives (no card data is ever stored here).
-- Draft prices and agent pay live in tables (plans, agent_pay_rates, settings), not in code.

create extension if not exists pgcrypto;

-- ---------- 1. Types ----------
create type app_role            as enum ('tenant','landlord','agent','admin');
create type role_app_kind       as enum ('landlord','agent');
create type role_app_status     as enum ('submitted','under_review','approved','declined','active');
create type id_doc_type         as enum ('nrc','driving_licence','passport');
create type listing_type        as enum ('room','boarding','flat','apartment','house','shop','land','farm');
create type listing_status      as enum ('draft','verification','unpaid','active','occupied','expired','rejected');
create type verification_status as enum ('draft','awaiting_payment','inspection_scheduled','verified','rejected');
create type size_band           as enum ('small','medium','large');
create type task_kind           as enum ('verification','renewal');
create type task_status         as enum ('open','offered','accepted','submitted','approved','handled_by_staff','cancelled');
create type report_decision     as enum ('approved','rejected','returned');
create type application_status  as enum ('submitted','accepted','declined','withdrawn');
create type payment_purpose     as enum ('subscription','verification','boost','agent_kit');
create type payment_status      as enum ('pending','recorded','verified','cancelled');
create type payout_status       as enum ('pending','paid');
create type kit_status          as enum ('to_collect','collected');

-- ---------- 2. Places ----------
create table provinces (
  id    smallserial primary key,
  name  text not null unique
);
create table towns (
  id           serial primary key,
  province_id  smallint not null references provinces(id),
  name         text not null,
  lat          double precision not null,
  lng          double precision not null,
  unique (province_id, name)
);

-- ---------- 3. People and roles ----------
-- One row per Supabase Auth user. Google and Apple sign-ins arrive with the email already confirmed;
-- email sign-ups must confirm (email_confirmed_at) before they can apply, save, list or inspect.
create table profiles (
  id                  uuid primary key references auth.users(id) on delete cascade,
  full_name           text not null,
  email               text not null unique,
  phone               text,
  auth_provider       text not null default 'email' check (auth_provider in ('email','google','apple')),
  email_confirmed_at  timestamptz,
  last_role           app_role not null default 'tenant',
  -- tenant "About me" (shown to landlords when they apply)
  occupation          text check (occupation in ('student','employed','self','none','other')),
  institution         text,
  from_town           text,
  household           text check (household in ('single','couple','family')),
  adults              smallint check (adults between 1 and 20),
  children            smallint check (children between 0 and 20),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create table user_roles (
  user_id     uuid not null references profiles(id) on delete cascade,
  role        app_role not null,
  granted_at  timestamptz not null default now(),
  granted_by  uuid references profiles(id),
  primary key (user_id, role)
);

-- Becoming a landlord or agent: apply -> admin approves -> applicant pays -> payment recorded -> role active.
-- ID numbers and document photos are sensitive: only the applicant and admins can read them (see RLS below).
create table role_applications (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references profiles(id) on delete cascade,
  kind                  role_app_kind not null,
  status                role_app_status not null default 'submitted',
  id_type               id_doc_type not null,
  id_number             text not null,
  id_doc_path           text not null,          -- Storage: private bucket "identity"
  selfie_path           text not null,          -- Storage: private bucket "identity"
  tpin                  text not null,
  address               text not null,
  ownership_via         text check (ownership_via in ('upload','email')),   -- landlords only
  ownership_doc_path    text,                                              -- landlords only
  home_town_id          int references towns(id),                          -- agents only
  experience_years      smallint check (experience_years between 0 and 70),
  experience            text,
  review_note           text,
  reviewed_by           uuid references profiles(id),
  reviewed_at           timestamptz,
  activated_at          timestamptz,
  created_at            timestamptz not null default now(),
  check (kind <> 'landlord' or ownership_via is not null),
  check (kind <> 'agent' or home_town_id is not null)
);
create index on role_applications (status, created_at);
create index on role_applications (user_id, kind);

-- ---------- 4. Plans, prices and agent pay (draft numbers, edit here not in code) ----------
create table plans (
  id            text primary key,              -- 'starter','landlord','pro'
  name          text not null,
  price_zmw     numeric(10,2) not null,        -- per month
  max_listings  int not null,
  max_photos    int not null,
  tier          smallint not null,
  perks         text[] not null default '{}',
  active        boolean not null default true
);
create table settings (
  key    text primary key,
  value  jsonb not null
);
-- e.g. ('verification_fee_zmw', 500), ('verification_days', 365), ('boost_week_zmw', 100),
--      ('agent_kit_fee_zmw', 300), ('agent_kit_items', ["Reflector vest","REZ agent ID card","REZ t-shirt and cap"]),
--      ('agent_free_km', 2), ('agent_per_km_zmw', 10), ('agent_max_travel_zmw', 200)
create table agent_pay_rates (
  band      size_band primary key,
  base_zmw  numeric(10,2) not null
);
create table type_size_bands (
  type  listing_type primary key,
  band  size_band not null
);

create table landlord_subscriptions (
  landlord_id  uuid primary key references profiles(id) on delete cascade,
  plan_id      text not null references plans(id),
  paid_until   timestamptz
);

-- ---------- 5. Listings ----------
create table listings (
  id                   uuid primary key default gen_random_uuid(),
  owner_id             uuid not null references profiles(id),
  title                text not null,
  type                 listing_type not null,
  town_id              int not null references towns(id),
  address              text not null,
  lat                  double precision not null,
  lng                  double precision not null,
  rent_zmw             numeric(12,2) not null check (rent_zmw >= 0),
  deposit_zmw          numeric(12,2) not null check (deposit_zmw >= 0),
  upfront_months       smallint not null check (upfront_months between 0 and 12),
  yard                 text,
  description          text,
  criteria             text[] not null default '{}',
  amenities            text[] not null default '{}',
  status               listing_status not null default 'draft',
  verification_status  verification_status not null default 'draft',
  verified_at          timestamptz,
  verified_until       timestamptz,
  flag_reverify        boolean not null default false,
  featured             boolean not null default false,
  boost_until          timestamptz,
  occupied_since       timestamptz,
  leaving_date         date,
  views                int not null default 0,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index on listings (status, town_id);
create index on listings (owner_id);
create index on listings (type, rent_zmw);

create table listing_photos (
  id            uuid primary key default gen_random_uuid(),
  listing_id    uuid not null references listings(id) on delete cascade,
  storage_path  text not null,                 -- Storage: public bucket "listing-photos"
  position      smallint not null default 0,
  source        text not null default 'owner' check (source in ('owner','agent')),
  uploaded_by   uuid references profiles(id),
  created_at    timestamptz not null default now()
);

create table listing_notes (                    -- history shown to staff
  id          bigserial primary key,
  listing_id  uuid not null references listings(id) on delete cascade,
  actor_id    uuid references profiles(id),
  text        text not null,
  created_at  timestamptz not null default now()
);

-- ---------- 6. Tenants: saved homes, applications, enquiries ----------
create table saved_listings (
  user_id     uuid not null references profiles(id) on delete cascade,
  listing_id  uuid not null references listings(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create table applications (
  id             uuid primary key default gen_random_uuid(),
  listing_id     uuid not null references listings(id) on delete cascade,
  tenant_id      uuid not null references profiles(id) on delete cascade,
  move_in        date,
  message        text,
  people         smallint,
  seen_property  boolean,
  meets          text[] not null default '{}',   -- criteria the tenant says they meet
  status         application_status not null default 'submitted',
  viewing_at     timestamptz,
  landlord_note  text,
  created_at     timestamptz not null default now(),
  unique (listing_id, tenant_id)
);

create table enquiries (
  id          bigserial primary key,
  listing_id  uuid not null references listings(id) on delete cascade,
  tenant_id   uuid references profiles(id),
  channel     text not null default 'whatsapp',
  created_at  timestamptz not null default now()
);

-- ---------- 7. Agents, inspections and verification ----------
create table agents (
  user_id            uuid primary key references profiles(id) on delete cascade,
  agent_code         text not null unique,      -- e.g. REZ-AG-1A2B3C, printed on the ID card
  status             text not null default 'approved' check (status in ('approved','suspended')),
  home_town_id       int not null references towns(id),
  lat                double precision not null, -- where pay distance is measured from
  lng                double precision not null,
  areas              int[] not null default '{}',   -- town ids they cover
  availability       text[] not null default '{}',
  kit                kit_status not null default 'to_collect',
  agreement_version  text not null,
  agreement_at       timestamptz not null default now(),
  created_at         timestamptz not null default now()
);

create table inspector_certificates (
  id             uuid primary key default gen_random_uuid(),
  cert_no        text not null unique,
  agent_id       uuid not null references agents(user_id) on delete cascade,
  issued_at      timestamptz not null default now(),
  expires_at     timestamptz not null,
  issued_by      uuid references profiles(id),
  revoked_at     timestamptz,
  revoke_reason  text
);

-- One open task per listing that needs an inspection. Pay is locked in when the agent accepts.
create table inspection_tasks (
  id               uuid primary key default gen_random_uuid(),
  listing_id       uuid not null references listings(id) on delete cascade,
  kind             task_kind not null default 'verification',
  status           task_status not null default 'open',
  agent_id         uuid references agents(user_id),
  offered_at       timestamptz,
  accepted_at      timestamptz,
  visit_date       date,
  pay_band         size_band,
  pay_base_zmw     numeric(10,2),
  pay_travel_zmw   numeric(10,2),
  pay_km           numeric(8,2),
  pay_total_zmw    numeric(10,2),
  staff_note       text,
  created_at       timestamptz not null default now()
);
create unique index one_live_task_per_listing on inspection_tasks (listing_id)
  where status in ('open','offered','accepted','submitted');

create table inspection_reports (
  id              uuid primary key default gen_random_uuid(),
  task_id         uuid not null unique references inspection_tasks(id) on delete cascade,
  agent_id        uuid not null references agents(user_id),
  checks          jsonb not null,               -- photosMatch, claimsTrue, addressCorrect, amenitiesPresent, habitable
  recommendation  text not null check (recommendation in ('pass','fail')),
  notes           text,
  submitted_at    timestamptz not null default now(),
  decision        report_decision,
  decided_by      uuid references profiles(id),
  decided_at      timestamptz,
  decision_note   text
);
create table report_files (
  id            uuid primary key default gen_random_uuid(),
  report_id     uuid not null references inspection_reports(id) on delete cascade,
  storage_path  text not null,                  -- Storage: private bucket "inspections"
  kind          text not null default 'photo' check (kind in ('photo','document'))
);

create table agent_payouts (
  id           uuid primary key default gen_random_uuid(),
  agent_id     uuid not null references agents(user_id),
  task_id      uuid not null unique references inspection_tasks(id),
  amount_zmw   numeric(10,2) not null,
  status       payout_status not null default 'pending',
  payout_ref   text,
  paid_at      timestamptz,
  paid_by      uuid references profiles(id),
  created_at   timestamptz not null default now()
);

-- ---------- 8. Payments (recorded by staff; nothing is charged by the site) ----------
create table payments (
  id                   uuid primary key default gen_random_uuid(),
  ref                  text not null unique,     -- REZ-YYMMDD-XXXX, shown to the payer
  payer_id             uuid not null references profiles(id),
  purpose              payment_purpose not null,
  amount_zmw           numeric(12,2) not null check (amount_zmw > 0),
  method               text not null check (method in ('mtn','airtel','binance','paypal')),
  listing_id           uuid references listings(id),
  plan_id              text references plans(id),
  boost_weeks          smallint,
  role_application_id  uuid references role_applications(id),
  status               payment_status not null default 'pending',
  transaction_id       text unique,             -- from the mobile money message
  paid_amount_zmw      numeric(12,2),
  paid_at              timestamptz,
  recorded_by          uuid references profiles(id),
  recorded_at          timestamptz,
  verified_by          uuid references profiles(id),
  verified_at          timestamptz,
  created_at           timestamptz not null default now(),
  check (purpose <> 'agent_kit' or role_application_id is not null),
  check (purpose not in ('verification','boost') or listing_id is not null)
);
create index on payments (status, created_at);

-- ---------- 9. Notifications and audit ----------
create table notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references profiles(id) on delete cascade,
  key         text not null,
  title       text not null,
  body        text,
  link        text,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index on notifications (user_id, read_at);

create table audit_log (
  id          bigserial primary key,
  actor_id    uuid references profiles(id),
  action      text not null,
  entity      text not null,
  entity_id   text,
  detail      jsonb,
  created_at  timestamptz not null default now()
);

-- ---------- 10. Helper functions ----------
create or replace function has_role(r app_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from user_roles where user_id = auth.uid() and role = r)
$$;

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$ select has_role('admin') $$;

-- Distance in km between two points (haversine), used for agent pay.
create or replace function km_between(lat1 float8, lng1 float8, lat2 float8, lng2 float8) returns float8
language sql immutable as $$
  select 12742 * asin(sqrt(power(sin(radians(lat2 - lat1) / 2), 2)
       + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)))
$$;

-- Agent pay for one listing: size base + travel beyond the free walking distance, capped.
create or replace function agent_pay(p_agent uuid, p_listing uuid)
returns table (band size_band, base_zmw numeric, travel_zmw numeric, km numeric, total_zmw numeric)
language sql stable as $$
  with a as (select lat, lng from agents where user_id = p_agent),
       l as (select lat, lng, type from listings where id = p_listing),
       s as (select (select (value)::numeric from settings where key = 'agent_free_km')        as free_km,
                    (select (value)::numeric from settings where key = 'agent_per_km_zmw')     as per_km,
                    (select (value)::numeric from settings where key = 'agent_max_travel_zmw') as max_travel),
       d as (select km_between(a.lat, a.lng, l.lat, l.lng)::numeric as km, b.band, r.base_zmw
             from a, l join type_size_bands b on b.type = l.type join agent_pay_rates r on r.band = b.band)
  select d.band, d.base_zmw,
         least(s.max_travel, greatest(0, ceil(d.km - s.free_km)) * s.per_km) as travel_zmw,
         round(d.km, 2),
         d.base_zmw + least(s.max_travel, greatest(0, ceil(d.km - s.free_km)) * s.per_km)
  from d, s
$$;

-- New profile + tenant role when someone signs up (Google, Apple or email).
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, email, auth_provider, email_confirmed_at)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
          new.email,
          coalesce(new.raw_app_meta_data->>'provider', 'email'),
          new.email_confirmed_at);
  insert into user_roles (user_id, role) values (new.id, 'tenant');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- ---------- 11. Row level security (first pass) ----------
alter table profiles               enable row level security;
alter table user_roles             enable row level security;
alter table role_applications      enable row level security;
alter table listings               enable row level security;
alter table listing_photos         enable row level security;
alter table applications           enable row level security;
alter table saved_listings         enable row level security;
alter table agents                 enable row level security;
alter table inspection_tasks       enable row level security;
alter table inspection_reports     enable row level security;
alter table payments               enable row level security;
alter table agent_payouts          enable row level security;
alter table notifications          enable row level security;

create policy "own profile"          on profiles          for all    using (id = auth.uid() or is_admin()) with check (id = auth.uid() or is_admin());
create policy "see own roles"        on user_roles        for select using (user_id = auth.uid() or is_admin());
create policy "admins grant roles"   on user_roles        for all    using (is_admin()) with check (is_admin());
create policy "own role apps"        on role_applications for select using (user_id = auth.uid() or is_admin());
create policy "apply for a role"     on role_applications for insert with check (user_id = auth.uid());
create policy "admins review apps"   on role_applications for update using (is_admin());
create policy "public live listings" on listings          for select using (status = 'active' or owner_id = auth.uid() or is_admin());
create policy "landlords add"        on listings          for insert with check (owner_id = auth.uid() and has_role('landlord'));
create policy "landlords edit own"   on listings          for update using (owner_id = auth.uid() or is_admin());
create policy "public photos"        on listing_photos    for select using (true);
create policy "tenant or landlord"   on applications      for select using (tenant_id = auth.uid() or is_admin()
                                       or exists (select 1 from listings l where l.id = listing_id and l.owner_id = auth.uid()));
create policy "tenants apply"        on applications      for insert with check (tenant_id = auth.uid());
create policy "own saved"            on saved_listings    for all    using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "agents see self"      on agents            for select using (user_id = auth.uid() or is_admin());
create policy "agents see tasks"     on inspection_tasks  for select using (is_admin() or (has_role('agent') and (status = 'open' or agent_id = auth.uid())));
create policy "agents own reports"   on inspection_reports for select using (agent_id = auth.uid() or is_admin());
create policy "agents file reports"  on inspection_reports for insert with check (agent_id = auth.uid());
create policy "own payments"         on payments          for select using (payer_id = auth.uid() or is_admin());
create policy "start a payment"      on payments          for insert with check (payer_id = auth.uid() and status = 'pending');
create policy "staff record pay"     on payments          for update using (is_admin());
create policy "own payouts"          on agent_payouts     for select using (agent_id = auth.uid() or is_admin());
create policy "own notifications"    on notifications     for all    using (user_id = auth.uid()) with check (user_id = auth.uid());
-- Still to do: accept/decline task and record payment as server functions (so pay is computed
-- by agent_pay() and roles switch on in one transaction), and Storage bucket policies.

-- ---------- 12. Starting data ----------
insert into provinces (name) values
 ('Lusaka'),('Copperbelt'),('Central'),('Southern'),('Eastern'),('Northern'),('Muchinga'),('Luapula'),('North-Western'),('Western');
insert into towns (province_id, name, lat, lng)
select p.id, t.name, t.lat, t.lng from (values
 ('Lusaka','Lusaka',-15.4167,28.2833),('Copperbelt','Ndola',-12.96,28.64),('Copperbelt','Kitwe',-12.81,28.21),
 ('Copperbelt','Chingola',-12.53,27.85),('Central','Kabwe',-14.44,28.45),('Southern','Livingstone',-17.85,25.86),
 ('Southern','Choma',-16.81,26.98),('Eastern','Chipata',-13.63,32.65),('Northern','Kasama',-10.21,31.18),
 ('Muchinga','Chinsali',-10.55,32.07),('Luapula','Mansa',-11.2,28.89),('North-Western','Solwezi',-12.17,26.39),
 ('Western','Mongu',-15.25,23.13)) as t(province, name, lat, lng)
join provinces p on p.name = t.province;

insert into plans (id, name, price_zmw, max_listings, max_photos, tier, perks) values
 ('starter','Starter',200,1,10,0,'{"1 active listing","10 photos","WhatsApp enquiries","Views & enquiry stats"}'),
 ('landlord','Landlord',350,5,15,1,'{"Up to 5 active listings","15 photos each","Views & enquiry stats","Priority inspection booking"}'),
 ('pro','Pro',1000,9999,30,2,'{"Unlimited listings","30 photos each","Featured on homepage","Social media promotion","Monthly performance report"}');

insert into agent_pay_rates (band, base_zmw) values ('small',100),('medium',150),('large',250);
insert into type_size_bands (type, band) values
 ('room','small'),('flat','small'),('apartment','small'),('boarding','medium'),('house','medium'),('shop','medium'),('land','large'),('farm','large');
insert into settings (key, value) values
 ('verification_fee_zmw','500'),('verification_days','365'),('boost_week_zmw','100'),
 ('agent_kit_fee_zmw','300'),('agent_kit_items','["Reflector vest","REZ agent ID card","REZ t-shirt and cap"]'),
 ('agent_free_km','2'),('agent_per_km_zmw','10'),('agent_max_travel_zmw','200');
