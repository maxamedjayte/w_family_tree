-- =====================================================================
--  Create the first SUPER ADMIN — Mohamed Nur
--  Run in the Supabase SQL Editor AFTER schema.sql.
--  Login: mohamedjayte16@gmail.com  /  maxamed123
--
--  Creates the Supabase Auth user + its email identity, and the
--  on_auth_user_created trigger fills public.app_users automatically.
-- =====================================================================
do $$
declare
  new_id     uuid := gen_random_uuid();
  user_email text := 'mohamedjayte16@gmail.com';
  user_pass  text := 'maxamed123';
  user_name  text := 'Mohamed Nur';
  user_phone text := '252616981411';
begin
  if exists (select 1 from auth.users where email = user_email) then
    raise notice 'User % already exists — skipping.', user_email;
    return;
  end if;

  -- 1) The auth user (password hashed with bcrypt)
  insert into auth.users (
    instance_id, id, aud, role, email,
    encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at,
    confirmation_token, recovery_token,
    email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    new_id, 'authenticated', 'authenticated', user_email,
    extensions.crypt(user_pass, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object(
      'full_name', user_name,
      'role', 'super_admin',
      'phone', user_phone
    ),
    now(), now(),
    '', '', '', ''
  );

  -- 2) The email identity (required for email/password login)
  insert into auth.identities (
    provider_id, user_id, identity_data, provider,
    last_sign_in_at, created_at, updated_at
  ) values (
    new_id::text, new_id,
    jsonb_build_object(
      'sub', new_id::text,
      'email', user_email,
      'email_verified', true,
      'phone_verified', false
    ),
    'email', now(), now(), now()
  );

  -- 3) Make sure the app_users row is a super_admin with phone set.
  insert into public.app_users (id, email, full_name, phone, role, is_active)
  values (new_id, user_email, user_name, user_phone, 'super_admin', true)
  on conflict (id) do update
    set role = 'super_admin',
        full_name = excluded.full_name,
        phone = excluded.phone,
        is_active = true;

  raise notice 'Super admin created: % (%).', user_name, user_email;
end $$;
