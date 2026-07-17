-- =====================================================================
--  ⚠️  DESTRUCTIVE RESET — wipes the entire `public` schema.
--  Use this to clear OLD tables before applying schema.sql fresh.
--
--  This does NOT touch:
--    • auth.users (your login accounts — clear those under
--      Authentication → Users, or they stay)
--    • storage buckets/objects (the `storage` schema is separate)
--
--  Run in the Supabase SQL Editor, then run schema.sql.
-- =====================================================================

drop schema public cascade;
create schema public;

-- Restore the default grants Supabase expects on the public schema.
grant usage on schema public to anon, authenticated, service_role;
grant all on schema public to postgres, service_role;

alter default privileges in schema public
  grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public
  grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public
  grant all on sequences to anon, authenticated, service_role;

-- Done. Now run supabase/schema.sql.
