-- Wayfold · base de datos en Supabase
-- Pegar entero en Supabase → SQL Editor → New query → Run. Se puede ejecutar más de una vez.
-- Todo lo que guarda la web va cifrado en el navegador: Supabase solo ve datos ilegibles.

-- Perfiles: la llave pública de cada usuario y su llave privada cifrada con su contraseña
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  uid text unique not null,           -- huella del nombre de usuario (no el nombre)
  pub text not null,
  kdf jsonb not null,
  wrap jsonb not null,
  created_at timestamptz default now()
);

-- Carpetas: el nombre, el icono y el color van cifrados en meta
create table if not exists public.folders (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users on delete cascade default auth.uid(),
  meta text not null,
  created_at timestamptz default now()
);

-- Miembros: la clave de la carpeta, cifrada para cada miembro con su llave pública
create table if not exists public.members (
  folder_id uuid references public.folders on delete cascade,
  user_id uuid references auth.users on delete cascade,
  epk text not null,
  salt text not null,
  key text not null,
  primary key (folder_id, user_id)
);

-- Viajes: cada viaje entero, cifrado con la clave de su carpeta
create table if not exists public.trips (
  id text not null,
  folder_id uuid references public.folders on delete cascade,
  data text not null,
  updated_at timestamptz default now(),
  updated_by uuid default auth.uid(),
  primary key (folder_id, id)
);

create or replace function public.is_member(f uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from members where folder_id = f and user_id = auth.uid())
$$;
create or replace function public.is_owner(f uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from folders where id = f and owner = auth.uid())
$$;

alter table public.profiles enable row level security;
alter table public.folders enable row level security;
alter table public.members enable row level security;
alter table public.trips enable row level security;

drop policy if exists "perfiles visibles" on public.profiles;
create policy "perfiles visibles" on public.profiles for select to authenticated using (true);
drop policy if exists "mi perfil" on public.profiles;
create policy "mi perfil" on public.profiles for insert to authenticated with check (id = auth.uid());
drop policy if exists "cambiar mi perfil" on public.profiles;
create policy "cambiar mi perfil" on public.profiles for update to authenticated using (id = auth.uid());
-- Para entrar hace falta leer la llave cifrada antes de iniciar sesión (sin la contraseña no sirve)
create or replace function public.login_key(u text) returns table (pub text, kdf jsonb, wrap jsonb)
language sql security definer stable set search_path = public as $$
  select pub, kdf, wrap from profiles where uid = u
$$;
grant execute on function public.login_key(text) to anon, authenticated;

drop policy if exists "ver mis carpetas" on public.folders;
create policy "ver mis carpetas" on public.folders for select to authenticated using (owner = auth.uid() or public.is_member(id));
drop policy if exists "crear carpeta" on public.folders;
create policy "crear carpeta" on public.folders for insert to authenticated with check (owner = auth.uid());
drop policy if exists "editar carpeta" on public.folders;
create policy "editar carpeta" on public.folders for update to authenticated using (public.is_member(id));
drop policy if exists "borrar carpeta" on public.folders;
create policy "borrar carpeta" on public.folders for delete to authenticated using (owner = auth.uid());

drop policy if exists "ver miembros" on public.members;
create policy "ver miembros" on public.members for select to authenticated using (user_id = auth.uid() or public.is_member(folder_id));
drop policy if exists "añadir miembros" on public.members;
create policy "añadir miembros" on public.members for insert to authenticated with check (public.is_owner(folder_id));
drop policy if exists "quitar miembros" on public.members;
create policy "quitar miembros" on public.members for delete to authenticated using (public.is_owner(folder_id) or user_id = auth.uid());

drop policy if exists "viajes de mis carpetas" on public.trips;
create policy "viajes de mis carpetas" on public.trips for all to authenticated using (public.is_member(folder_id)) with check (public.is_member(folder_id));

-- Fotos cifradas: bucket privado «wayfold», una subcarpeta por carpeta de viaje
insert into storage.buckets (id, name, public) values ('wayfold', 'wayfold', false) on conflict (id) do nothing;
drop policy if exists "fotos de mis carpetas" on storage.objects;
create policy "fotos de mis carpetas" on storage.objects for all to authenticated
  using (bucket_id = 'wayfold' and public.is_member(((storage.foldername(name))[1])::uuid))
  with check (bucket_id = 'wayfold' and public.is_member(((storage.foldername(name))[1])::uuid));
