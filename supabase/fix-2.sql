-- Wayfold · ajuste 2: recuperar cuenta, invitar por enlace, enlace de solo lectura y borrar cuenta.
-- Pegar entero en Supabase → SQL Editor → New query → Run. Se puede ejecutar más de una vez.
-- Igual que antes, todo lo que se guarda va cifrado en el navegador: Supabase solo ve datos ilegibles.

create extension if not exists pgcrypto with schema extensions;

-- 1. Código de recuperación -------------------------------------------------------------
-- La llave privada de cada usuario se guarda una segunda vez, cifrada con su código de recuperación.
alter table public.profiles add column if not exists rkdf jsonb;
alter table public.profiles add column if not exists rwrap jsonb;
-- Prueba de que alguien tiene el código (derivada del código; aquí solo se guarda su hash)
create table if not exists public.recovery (
  id uuid primary key references auth.users on delete cascade,
  uid text unique not null,
  hash text not null,
  updated_at timestamptz default now()
);
alter table public.recovery enable row level security; -- sin reglas: nadie la lee directamente

create or replace function public.wayfold_set_recovery(proof text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare u text;
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;
  if length(proof) < 30 then raise exception 'prueba no válida'; end if;
  select uid into u from profiles where id = auth.uid();
  if u is null then raise exception 'sin perfil'; end if;
  insert into recovery (id, uid, hash) values (auth.uid(), u, extensions.crypt(proof, extensions.gen_salt('bf')))
  on conflict (id) do update set hash = excluded.hash, updated_at = now();
end $$;
revoke all on function public.wayfold_set_recovery(text) from public;
grant execute on function public.wayfold_set_recovery(text) to authenticated;

-- La llave cifrada con el código (sin el código no sirve de nada)
create or replace function public.recover_key(u text) returns table (pub text, rkdf jsonb, rwrap jsonb)
language sql security definer stable set search_path = public as $$
  select pub, rkdf, rwrap from profiles where uid = u and rwrap is not null
$$;
grant execute on function public.recover_key(text) to anon, authenticated;

-- Con la prueba correcta, pone la nueva contraseña de acceso
create or replace function public.wayfold_recover(u text, proof text, pw text) returns boolean
language plpgsql security definer set search_path = public, auth, extensions as $$
declare r record;
begin
  if length(pw) < 30 then raise exception 'clave no válida'; end if;
  select * into r from recovery where uid = u;
  if r is null or r.hash <> extensions.crypt(proof, r.hash) then
    perform pg_sleep(1);
    return false;
  end if;
  update auth.users set encrypted_password = extensions.crypt(pw, extensions.gen_salt('bf')), updated_at = now() where id = r.id;
  return true;
end $$;
revoke all on function public.wayfold_recover(text, text, text) from public;
grant execute on function public.wayfold_recover(text, text, text) to anon, authenticated;

-- 2. Invitar por enlace ----------------------------------------------------------------
-- La clave de la carpeta va cifrada con una clave que solo está en el enlace (tras el #).
create table if not exists public.invites (
  id uuid primary key default gen_random_uuid(),
  folder_id uuid not null references public.folders on delete cascade,
  key text not null,
  created_at timestamptz default now(),
  expires_at timestamptz default now() + interval '14 days'
);
alter table public.invites enable row level security;
drop policy if exists "invitaciones de mis carpetas" on public.invites;
create policy "invitaciones de mis carpetas" on public.invites for all to authenticated
  using (public.is_owner(folder_id)) with check (public.is_owner(folder_id));
grant select, insert, update, delete on public.invites to authenticated;

create or replace function public.invite_get(i uuid) returns table (folder_id uuid, key text)
language sql security definer stable set search_path = public as $$
  select folder_id, key from invites where id = i and expires_at > now()
$$;
grant execute on function public.invite_get(uuid) to authenticated;

create or replace function public.wayfold_join(i uuid, epk text, salt text, k text) returns uuid
language plpgsql security definer set search_path = public as $$
declare f uuid;
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;
  select folder_id into f from invites where id = i and expires_at > now();
  if f is null then raise exception 'invitación caducada'; end if;
  insert into members (folder_id, user_id, epk, salt, key) values (f, auth.uid(), epk, salt, k)
  on conflict (folder_id, user_id) do nothing;
  return f;
end $$;
revoke all on function public.wayfold_join(uuid, text, text, text) from public;
grant execute on function public.wayfold_join(uuid, text, text, text) to authenticated;

-- 3. Enlace de solo lectura para la familia -------------------------------------------
-- Una copia del viaje (sin localizadores ni cuentas), cifrada con una clave que solo está en el enlace.
create table if not exists public.shares (
  id uuid primary key default gen_random_uuid(),
  folder_id uuid not null references public.folders on delete cascade,
  trip_id text not null,
  data text not null,
  updated_at timestamptz default now()
);
alter table public.shares enable row level security;
drop policy if exists "compartidos de mis carpetas" on public.shares;
create policy "compartidos de mis carpetas" on public.shares for all to authenticated
  using (public.is_member(folder_id)) with check (public.is_member(folder_id));
grant select, insert, update, delete on public.shares to authenticated;

create or replace function public.share_get(i uuid) returns text
language sql security definer stable set search_path = public as $$
  select data from shares where id = i
$$;
grant execute on function public.share_get(uuid) to anon, authenticated;

-- 4. Borrar mi cuenta -------------------------------------------------------------------
-- Borra el usuario; en cascada se van su perfil, sus carpetas (con sus viajes) y sus accesos.
create or replace function public.wayfold_delete_me() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.wayfold_delete_me() from public;
grant execute on function public.wayfold_delete_me() to authenticated;
