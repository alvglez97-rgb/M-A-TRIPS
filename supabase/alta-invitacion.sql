-- Wayfold · alta solo con invitación.
-- Pegar entero en Supabase → SQL Editor → New query → Run. Se puede ejecutar más de una vez.
-- No toca usuarios, carpetas, viajes ni invitaciones ya creadas: quien ya tiene usuario entra igual que siempre.
-- Necesita fix-2.sql. Publicar antes la web que manda la invitación (versión 70 o posterior).

begin;

-- 1. El alta de antes, sin invitación, deja de existir ---------------------------------------
drop function if exists public.wayfold_signup(text, text);

-- 2. El alta nueva exige una invitación a una carpeta que exista y no haya caducado -----------
create or replace function public.wayfold_signup(u text, pw text, inv uuid) returns void
language plpgsql security definer set search_path = public, auth, extensions as $$
declare
  new_id uuid := gen_random_uuid();
  em text := u || '@users.wayfold.app';
begin
  if not exists (select 1 from invites where id = inv and expires_at > now()) then
    raise exception 'invitación caducada o inexistente' using errcode = '42501';
  end if;
  if u !~ '^[0-9a-f]{20}$' then raise exception 'usuario no válido'; end if;
  if length(pw) < 30 then raise exception 'clave no válida'; end if;
  if exists (select 1 from auth.users where email = em) then raise exception 'ya existe' using errcode = '23505'; end if;
  perform set_config('wayfold.alta', new_id::text, true);
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new)
  values ('00000000-0000-0000-0000-000000000000', new_id, 'authenticated', 'authenticated', em,
    extensions.crypt(pw, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), new_id, new_id::text,
    jsonb_build_object('sub', new_id::text, 'email', em, 'email_verified', true), 'email', now(), now(), now());
  perform set_config('wayfold.alta', '', true);
end $$;
revoke all on function public.wayfold_signup(text, text, uuid) from public;
grant execute on function public.wayfold_signup(text, text, uuid) to anon, authenticated;

-- 3. Tampoco por el registro propio de Supabase, que no pasa por la web ------------------------
create or replace function public.solo_con_invitacion() returns trigger
language plpgsql set search_path = public as $$
begin
  if coalesce(current_setting('wayfold.alta', true), '') <> new.id::text then
    raise exception 'Wayfold es por invitación' using errcode = '42501';
  end if;
  return new;
end $$;
-- La comprueba quien inserta el usuario; no hace falta que nadie pueda llamarla desde la web
drop trigger if exists solo_con_invitacion on auth.users;
create trigger solo_con_invitacion before insert on auth.users for each row execute function public.solo_con_invitacion();

commit;
notify pgrst, 'reload schema';

-- Para comprobarlo, en una consulta nueva. Tiene que salir una sola fila: u text, pw text, inv uuid
--   select pg_get_function_identity_arguments(oid) from pg_proc where proname = 'wayfold_signup';

-- Para deshacerlo y volver al alta abierta:
--   drop trigger if exists solo_con_invitacion on auth.users;
--   drop function if exists public.solo_con_invitacion();
--   drop function if exists public.wayfold_signup(text, text, uuid);
--   y pegar otra vez fix-1.sql
