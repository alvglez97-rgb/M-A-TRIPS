-- Wayfold · ajuste 3: correo de contacto y avatar de cada usuario.
-- Pegar entero en Supabase → SQL Editor → New query → Run. Se puede ejecutar más de una vez.
-- Solo añade cosas nuevas: no toca usuarios, carpetas ni viajes.

-- 1. Correo ------------------------------------------------------------------------------
-- Es lo único que NO va cifrado: hay que poder leerlo para escribir a la gente.
-- Cada usuario solo ve y cambia el suyo. No sirve para entrar ni para recuperar la contraseña.
create table if not exists public.contactos (
  id uuid primary key default auth.uid() references auth.users on delete cascade,
  email text not null check (length(email) <= 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  alertas boolean not null default false,
  noticias boolean not null default false,
  alertas_desde timestamptz,             -- cuándo dio permiso para cada cosa (lo pone el servidor)
  noticias_desde timestamptz,
  updated_at timestamptz not null default now()
);
create or replace function public.contactos_fechas() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' and new.email = old.email then
    new.alertas_desde := case when not new.alertas then null when old.alertas then old.alertas_desde else now() end;
    new.noticias_desde := case when not new.noticias then null when old.noticias then old.noticias_desde else now() end;
  else
    new.alertas_desde := case when new.alertas then now() end;
    new.noticias_desde := case when new.noticias then now() end;
  end if;
  return new;
end $$;
drop trigger if exists contactos_fechas on public.contactos;
create trigger contactos_fechas before insert or update on public.contactos for each row execute function public.contactos_fechas();

alter table public.contactos enable row level security;
drop policy if exists "mi correo" on public.contactos;
create policy "mi correo" on public.contactos for all to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke all on public.contactos from public, anon;
grant select, insert, update, delete on public.contactos to authenticated;

-- 2. Avatar y pegatinas ------------------------------------------------------------------
-- La lista va cifrada en el navegador con una clave que solo puede calcular su dueño.
create table if not exists public.ajustes (
  id uuid primary key default auth.uid() references auth.users on delete cascade,
  data text not null,
  updated_at timestamptz not null default now()
);
alter table public.ajustes enable row level security;
drop policy if exists "mis ajustes" on public.ajustes;
create policy "mis ajustes" on public.ajustes for all to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke all on public.ajustes from public, anon;
grant select, insert, update, delete on public.ajustes to authenticated;

-- Las imágenes, también cifradas, van al mismo bucket en una subcarpeta con el id del usuario
drop policy if exists "mis imágenes" on storage.objects;
create policy "mis imágenes" on storage.objects for all to authenticated
  using (bucket_id = 'wayfold' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'wayfold' and (storage.foldername(name))[1] = auth.uid()::text);

-- Para ver a quién escribir (solo desde el SQL Editor):
--   select email from public.contactos where noticias;   -- noticias
--   select email from public.contactos where alertas;    -- alertas
