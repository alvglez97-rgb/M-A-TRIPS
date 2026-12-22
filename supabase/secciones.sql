-- Wayfold · control de acceso a las secciones del portal. Cerrado por defecto.
-- Pegar entero en Supabase → SQL Editor → New query → Run. Se puede ejecutar más de una vez:
-- no toca carpetas, viajes ni usuarios, y no reabre ni cierra lo que ya estuviera decidido.
-- Cómo abrir una sección: README.md, «Abrir una sección».

-- Estado de cada sección. Para estar abierta hace falta que exista y que el propietario la autorice.
create table if not exists public.secciones (
  id text primary key,
  estado text not null default 'en_desarrollo' check (estado in ('en_desarrollo', 'abierto')),
  implementado boolean not null default false,
  autorizado_en timestamptz,
  constraint abierto_solo_autorizado check (estado <> 'abierto' or (implementado and autorizado_en is not null))
);
insert into public.secciones (id) values ('plans'), ('dining'), ('directory'), ('community'), ('talks') on conflict (id) do nothing;

-- Qué usuario puede entrar en qué sección
create table if not exists public.secciones_acceso (
  module_id text references public.secciones on delete cascade,
  user_id uuid references auth.users on delete cascade,
  primary key (module_id, user_id)
);

-- Sin reglas y sin permisos: desde la web nadie puede leer ni cambiar estas tablas
alter table public.secciones enable row level security;
alter table public.secciones_acceso enable row level security;
revoke all on public.secciones, public.secciones_acceso from public, anon, authenticated;

-- Lo único que se puede preguntar: «¿puedo entrar yo en esta sección?». Ante la duda, no.
create or replace function public.puede_entrar(m text) returns boolean
language sql security definer stable set search_path = public as $$
  select auth.uid() is not null and exists (
    select 1 from secciones c join secciones_acceso a on a.module_id = c.id
     where c.id = m and c.estado = 'abierto' and c.implementado and c.autorizado_en is not null
       and a.user_id = auth.uid())
$$;
revoke all on function public.puede_entrar(text) from public, anon;
grant execute on function public.puede_entrar(text) to authenticated;
