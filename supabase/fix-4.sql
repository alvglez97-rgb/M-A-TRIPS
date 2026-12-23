-- Wayfold · ajuste 4: ficha de cada usuario y panel de usuarios para quien gestiona Wayfold.
-- Pegar entero en Supabase → SQL Editor → New query → Run. Se puede ejecutar más de una vez.
-- Solo añade cosas nuevas: no toca usuarios, carpetas ni viajes. Necesita fix-3.sql.
-- Después hay que decir quién es el gestor (ver el final).

-- 1. Ficha -------------------------------------------------------------------------------
-- No va cifrada: la lee quien gestiona Wayfold. Cada usuario solo ve y cambia la suya.
create table if not exists public.fichas (
  id uuid primary key default auth.uid() references auth.users on delete cascade,
  usuario text check (length(usuario) <= 60),
  alias text check (length(alias) <= 40),
  nacimiento date check (nacimiento >= date '1900-01-01'),
  planes text[] not null default '{}' check (cardinality(planes) <= 20 and length(array_to_string(planes, ',')) <= 400),
  updated_at timestamptz not null default now()
);
-- El nombre de usuario solo se guarda si es el de verdad: su huella tiene que coincidir con la del perfil
create or replace function public.huella_usuario(u text) returns text
language sql immutable set search_path = public as $$
  select left(encode(sha256(convert_to('wayfold-user:' || lower(regexp_replace(btrim(normalize(u, NFC)), '\s+', ' ', 'g')), 'UTF8')), 'hex'), 20)
$$;
create or replace function public.fichas_revisar() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if new.nacimiento > current_date - interval '14 years' then raise exception 'edad mínima' using errcode = '23514'; end if;
  if not exists (select 1 from profiles p where p.id = new.id and p.uid = huella_usuario(new.usuario)) then new.usuario := null; end if;
  return new;
end $$;
drop trigger if exists fichas_revisar on public.fichas;
create trigger fichas_revisar before insert or update on public.fichas for each row execute function public.fichas_revisar();

alter table public.fichas enable row level security;
drop policy if exists "mi ficha" on public.fichas;
create policy "mi ficha" on public.fichas for all to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke all on public.fichas from public, anon;
grant select, insert, update, delete on public.fichas to authenticated;

-- 2. Gestor ------------------------------------------------------------------------------
-- Sin reglas y sin permisos: desde la web nadie puede leer ni cambiar esta lista.
create table if not exists public.gestores (
  user_id uuid primary key references auth.users on delete cascade
);
alter table public.gestores enable row level security;
revoke all on public.gestores from public, anon, authenticated;

create or replace function public.es_gestor() returns boolean
language sql security definer stable set search_path = public as $$
  select auth.uid() is not null and exists (select 1 from gestores where user_id = auth.uid())
$$;
revoke all on function public.es_gestor() from public, anon;
grant execute on function public.es_gestor() to authenticated;

-- Todos los usuarios. Si no lo pide el gestor, da error y no devuelve nada.
create or replace function public.gestor_usuarios() returns jsonb
language plpgsql security definer stable set search_path = public as $$
begin
  if not es_gestor() then raise exception 'sin permiso' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
      'alta', p.created_at, 'usuario', f.usuario, 'alias', f.alias, 'nacimiento', f.nacimiento,
      'planes', coalesce(f.planes, '{}'), 'email', c.email,
      'alertas', coalesce(c.alertas, false), 'noticias', coalesce(c.noticias, false)
    ) order by p.created_at desc), '[]'::jsonb)
    from profiles p left join fichas f on f.id = p.id left join contactos c on c.id = p.id);
end $$;
revoke all on function public.gestor_usuarios() from public, anon;
grant execute on function public.gestor_usuarios() to authenticated;

-- Nombrar gestor: solo desde el SQL Editor, no desde la web
create or replace function public.hacer_gestor(u text) returns text
language plpgsql set search_path = public as $$
declare i uuid;
begin
  select id into i from profiles where uid = huella_usuario(u);
  if i is null then return 'No existe el usuario ' || u; end if;
  insert into gestores (user_id) values (i) on conflict do nothing;
  return 'Listo: ' || u || ' ya es gestor';
end $$;
revoke all on function public.hacer_gestor(text) from public, anon, authenticated;

-- Para nombrar al gestor, en una consulta nueva:
--   select public.hacer_gestor('tu nombre de usuario');
-- Para quitar a todos los gestores:
--   delete from public.gestores;
