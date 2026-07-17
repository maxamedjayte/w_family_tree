-- =====================================================================
--  MIGRATION v3 — locations, person details, work & education
--  Run in the Supabase SQL Editor AFTER schema.sql. Safe to re-run.
-- =====================================================================

-- ---------- Enums ----------
do $$ begin
  create type public.employment_status as enum ('working','not_working','student');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.marital_status as enum ('single','married','divorced','widowed');
exception when duplicate_object then null; end $$;

-- =====================================================================
--  LOCATIONS — Country > Region > City (each registerable)
-- =====================================================================
create table if not exists public.countries (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  code       text,
  created_at timestamptz not null default now()
);

create table if not exists public.regions (
  id         uuid primary key default gen_random_uuid(),
  country_id uuid not null references public.countries(id) on delete cascade,
  name       text not null,
  created_at timestamptz not null default now(),
  unique (country_id, name)
);

create table if not exists public.cities (
  id         uuid primary key default gen_random_uuid(),
  region_id  uuid not null references public.regions(id) on delete cascade,
  country_id uuid references public.countries(id) on delete cascade,
  name       text not null,
  created_at timestamptz not null default now(),
  unique (region_id, name)
);

create index if not exists regions_country_idx on public.regions(country_id);
create index if not exists cities_region_idx   on public.cities(region_id);
create index if not exists cities_country_idx   on public.cities(country_id);

-- =====================================================================
--  PERSONS — new columns
-- =====================================================================
alter table public.persons add column if not exists title             text;
alter table public.persons add column if not exists biography         text;
alter table public.persons add column if not exists employment_status public.employment_status;
alter table public.persons add column if not exists marital_status    public.marital_status;
alter table public.persons add column if not exists country_id        uuid references public.countries(id) on delete set null;
alter table public.persons add column if not exists region_id         uuid references public.regions(id)   on delete set null;
alter table public.persons add column if not exists city_id           uuid references public.cities(id)    on delete set null;

create index if not exists persons_country_idx on public.persons(country_id);
create index if not exists persons_region_idx  on public.persons(region_id);
create index if not exists persons_city_idx    on public.persons(city_id);

-- =====================================================================
--  PERSON WORK EXPERIENCES
-- =====================================================================
create table if not exists public.person_work_experiences (
  id         uuid primary key default gen_random_uuid(),
  person_id  uuid not null references public.persons(id) on delete cascade,
  company    text,
  position   text,
  work_place text,
  country    text default 'Somalia',
  city       text default 'Mogadishu',
  from_date  date,
  to_date    date,
  present    boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists work_person_idx on public.person_work_experiences(person_id);

-- =====================================================================
--  PERSON EDUCATIONS
-- =====================================================================
create table if not exists public.person_educations (
  id              uuid primary key default gen_random_uuid(),
  person_id       uuid not null references public.persons(id) on delete cascade,
  level           text,     -- Primary School, Secondary School, Diploma, Bachelor Degree, Master Degree, PhD
  education_place text,
  country         text default 'Somalia',
  city            text default 'Mogadishu',
  from_date       date,
  to_date         date,
  present         boolean not null default false,
  created_at      timestamptz not null default now()
);
create index if not exists edu_person_idx on public.person_educations(person_id);

-- =====================================================================
--  ROW LEVEL SECURITY — read for any authenticated user, write for admins
-- =====================================================================
do $$
declare t text;
begin
  foreach t in array array[
    'countries','regions','cities',
    'person_work_experiences','person_educations'
  ]
  loop
    execute format('alter table public.%I enable row level security;', t);

    execute format('drop policy if exists %I on public.%I;', t||'_select', t);
    execute format(
      'create policy %I on public.%I for select using (auth.role() = ''authenticated'');',
      t||'_select', t);

    execute format('drop policy if exists %I on public.%I;', t||'_insert', t);
    execute format(
      'create policy %I on public.%I for insert with check (public.is_admin());',
      t||'_insert', t);

    execute format('drop policy if exists %I on public.%I;', t||'_update', t);
    execute format(
      'create policy %I on public.%I for update using (public.is_admin()) with check (public.is_admin());',
      t||'_update', t);

    execute format('drop policy if exists %I on public.%I;', t||'_delete', t);
    execute format(
      'create policy %I on public.%I for delete using (public.is_admin());',
      t||'_delete', t);
  end loop;
end $$;

-- =====================================================================
--  Seed Somalia + a few regions/cities to start with (optional, safe).
-- =====================================================================
insert into public.countries (name, code)
values ('Somalia', 'SO')
on conflict (name) do nothing;

do $$
declare so uuid; banadir uuid;
begin
  select id into so from public.countries where name = 'Somalia';

  insert into public.regions (country_id, name) values (so, 'Banadir')
    on conflict (country_id, name) do nothing;
  select id into banadir from public.regions where country_id = so and name = 'Banadir';

  insert into public.cities (region_id, country_id, name)
  values (banadir, so, 'Mogadishu')
  on conflict (region_id, name) do nothing;
end $$;

-- =====================================================================
--  DONE.
-- =====================================================================
