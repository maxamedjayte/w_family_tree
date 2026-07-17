-- =====================================================================
--  FAMILY TREE MANAGEMENT SYSTEM — DATABASE SCHEMA  (v2)
--  Run the WHOLE file in the Supabase SQL Editor.
--
--  TWO domains, kept separate on purpose:
--    • app_users  — accounts that can LOG IN (role-based). 1:1 with auth.users.
--    • persons    — the family tree (Person Profiles). No login required.
-- =====================================================================

-- ---------- Enums ----------
do $$ begin
  create type public.user_role   as enum ('super_admin','admin','finance','member');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.person_type as enum ('ROOT','PERSON');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.gender_type as enum ('male','female');
exception when duplicate_object then null; end $$;

-- =====================================================================
--  APP_USERS  — login accounts (1:1 with auth.users)
-- =====================================================================
create table if not exists public.app_users (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text,
  full_name  text,
  phone      text,
  avatar_url text,
  role       public.user_role not null default 'member',
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.app_users is 'System login accounts with roles. Separate from the persons/family tree.';

-- =====================================================================
--  PERSONS  — the family tree (Person Profiles)
-- =====================================================================
create table if not exists public.persons (
  id            uuid primary key default gen_random_uuid(),
  person_type   public.person_type not null default 'PERSON',
  parent_id     uuid references public.persons(id) on delete set null,
  first_name    text not null,
  middle_name   text,
  last_name     text,          -- auto-filled from parent (parent's own two names); manual for ROOT
  full_name     text,          -- denormalized 3-name display, e.g. "Mohamed Nur Hashi"
  nickname      text,
  gender        public.gender_type,
  birth_date    date,
  death_date    date,
  country       text default 'Somalia',
  city          text,
  address       text,
  phone_number  text,
  profile_photo text,          -- public URL in the person-photos storage bucket
  created_by    uuid references auth.users(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint root_has_no_parent check (
    (person_type = 'ROOT'  and parent_id is null) or (person_type = 'PERSON')
  )
);

comment on table public.persons is 'Family members (Person Profiles). Most have no login account.';

create index if not exists persons_parent_id_idx on public.persons(parent_id);
create index if not exists persons_full_name_idx on public.persons(full_name);

-- =====================================================================
--  HELPER FUNCTIONS
-- =====================================================================
create or replace function public.current_user_role()
returns public.user_role
language sql stable security definer set search_path = public
as $$ select role from public.app_users where id = auth.uid() $$;

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$ select public.current_user_role() in ('super_admin','admin') $$;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists trg_app_users_updated on public.app_users;
create trigger trg_app_users_updated before update on public.app_users
  for each row execute function public.set_updated_at();

drop trigger if exists trg_persons_updated on public.persons;
create trigger trg_persons_updated before update on public.persons
  for each row execute function public.set_updated_at();

-- Auto-create an app_users row when a new auth user is created.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.app_users (id, email, full_name, phone, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    new.raw_user_meta_data->>'phone',
    coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'member')
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================================
--  ROW LEVEL SECURITY
-- =====================================================================
alter table public.app_users enable row level security;
alter table public.persons   enable row level security;

-- ---- app_users ----
drop policy if exists app_users_select on public.app_users;
create policy app_users_select on public.app_users
  for select using ( id = auth.uid() or public.is_admin() );

drop policy if exists app_users_update on public.app_users;
create policy app_users_update on public.app_users
  for update using ( public.is_admin() ) with check ( public.is_admin() );

drop policy if exists app_users_insert on public.app_users;
create policy app_users_insert on public.app_users
  for insert with check ( public.is_admin() );

drop policy if exists app_users_delete on public.app_users;
create policy app_users_delete on public.app_users
  for delete using ( public.current_user_role() = 'super_admin' );

-- ---- persons ----
drop policy if exists persons_select on public.persons;
create policy persons_select on public.persons
  for select using ( auth.role() = 'authenticated' );

drop policy if exists persons_insert on public.persons;
create policy persons_insert on public.persons
  for insert with check ( public.is_admin() );

drop policy if exists persons_update on public.persons;
create policy persons_update on public.persons
  for update using ( public.is_admin() ) with check ( public.is_admin() );

drop policy if exists persons_delete on public.persons;
create policy persons_delete on public.persons
  for delete using ( public.is_admin() );

-- =====================================================================
--  STORAGE — bucket for person profile photos
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('person-photos', 'person-photos', true)
on conflict (id) do nothing;

drop policy if exists person_photos_read on storage.objects;
create policy person_photos_read on storage.objects
  for select using ( bucket_id = 'person-photos' );

drop policy if exists person_photos_write on storage.objects;
create policy person_photos_write on storage.objects
  for insert with check ( bucket_id = 'person-photos' and public.is_admin() );

drop policy if exists person_photos_update on storage.objects;
create policy person_photos_update on storage.objects
  for update using ( bucket_id = 'person-photos' and public.is_admin() );

drop policy if exists person_photos_delete on storage.objects;
create policy person_photos_delete on storage.objects
  for delete using ( bucket_id = 'person-photos' and public.is_admin() );

-- =====================================================================
--  DONE.  Next: run supabase/seed_admin.sql to create the first user.
-- =====================================================================
