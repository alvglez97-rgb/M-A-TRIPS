-- Wayfold · ajuste 1. Pegar entero en SQL Editor → New query → Run. Se puede ejecutar más de una vez.

-- 1. Permisos: los usuarios con sesión pueden usar las tablas (las reglas de acceso siguen mandando)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.folders, public.members, public.trips to authenticated;
grant execute on function public.is_member(uuid), public.is_owner(uuid) to authenticated;

-- 2. Alta de usuarios sin correo: Wayfold usa nombres de usuario, no emails
create extension if not exists pgcrypto with schema extensions;
create or replace function public.wayfold_signup(u text, pw text) returns void
language plpgsql security definer set search_path = public, auth, extensions as $$
declare
  new_id uuid := gen_random_uuid();
  em text := u || '@users.wayfold.app';
begin
  if u !~ '^[0-9a-f]{20}$' then raise exception 'usuario no válido'; end if;
  if length(pw) < 30 then raise exception 'clave no válida'; end if;
  if exists (select 1 from auth.users where email = em) then raise exception 'ya existe' using errcode = '23505'; end if;
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new)
  values ('00000000-0000-0000-0000-000000000000', new_id, 'authenticated', 'authenticated', em,
    extensions.crypt(pw, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), new_id, new_id::text,
    jsonb_build_object('sub', new_id::text, 'email', em, 'email_verified', true), 'email', now(), now(), now());
end $$;
revoke all on function public.wayfold_signup(text, text) from public;
grant execute on function public.wayfold_signup(text, text) to anon, authenticated;
