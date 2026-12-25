-- Wayfold · ajuste 5: correo a quien añaden a una carpeta.
-- Pegar entero en Supabase → SQL Editor → New query → Run. Se puede ejecutar más de una vez.
-- Solo añade cosas nuevas: no toca usuarios, carpetas ni viajes. Necesita fix-3.sql y fix-4.sql.
--
-- Los correos los envía Resend (resend.com). Hace falta, una sola vez:
--   1. Crear la cuenta en Resend y añadir el dominio wayfold.me en Domains. Resend da unos registros DNS:
--      se copian donde se gestiona el dominio y se espera a que ponga «Verified».
--   2. Crear una clave en API Keys con permiso «Sending access».
--   3. Guardarla aquí, en una consulta nueva (queda cifrada en Vault y la web no puede leerla):
--        select vault.create_secret('re_LA_CLAVE', 'resend_api_key');
--   4. Probar con tu correo:
--        select public.probar_correo('tu@correo.com');
--      Si no llega, el motivo sale (durante unas horas) en:
--        select created, status_code, content, error_msg from net._http_response order by created desc limit 5;
-- Para cambiar la clave:
--   select vault.update_secret((select id from vault.secrets where name = 'resend_api_key'), 're_LA_NUEVA');
-- Para dejar de enviar correos:
--   drop trigger if exists avisar_miembro on public.members;

create extension if not exists pg_net with schema extensions;

-- 1. Enviar un correo --------------------------------------------------------------------
-- Desde la web nadie puede llamar a esta función. Sin clave guardada, no hace nada.
create or replace function public.enviar_correo(para text, asunto text, texto text, html text) returns boolean
language plpgsql security definer set search_path = public as $$
declare clave text;
begin
  select decrypted_secret into clave from vault.decrypted_secrets where name = 'resend_api_key';
  if clave is null then return false; end if;
  perform net.http_post(
    url := 'https://api.resend.com/emails',
    headers := jsonb_build_object('Content-Type', 'application/json', 'User-Agent', 'wayfold/1.0', 'Authorization', 'Bearer ' || clave),
    body := jsonb_build_object('from', 'Wayfold <avisos@wayfold.me>', 'to', jsonb_build_array(para), 'subject', asunto, 'text', texto, 'html', html),
    timeout_milliseconds := 10000);
  return true;
end $$;
revoke all on function public.enviar_correo(text, text, text, text) from public, anon, authenticated;

-- 2. El aviso ----------------------------------------------------------------------------
-- No dice el nombre de la carpeta: va cifrado y el servidor no lo sabe.
-- quien: nombre de usuario de quien añade. Lo elige cada uno, así que solo se pone si no puede parecer un enlace.
create or replace function public.aviso_carpeta(para text, quien text) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  q text := case when quien ~ '^[[:alnum:]_ -]{1,40}$' then '@' || quien else 'Alguien' end;
  enlace text := 'https://wayfold.me/#travel';
  pie text := 'Recibes este correo porque aceptaste las alertas de Wayfold. Puedes quitarlas en Ajustes, en Datos personales.';
begin
  return enviar_correo(para, 'Te han añadido a una carpeta de viaje',
    q || ' te ha añadido a una carpeta de viaje en Wayfold.' || E'\n\nEntra con tu usuario para verla: ' || enlace || E'\n\n' || pie,
    '<div style="background:#FAF9F6;padding:32px 16px;font-family:Helvetica,Arial,sans-serif;color:#152022"><div style="max-width:480px;margin:0 auto">'
    || '<p style="margin:0 0 32px;font-size:14px;letter-spacing:4px">WAYFOLD</p>'
    || '<h1 style="margin:0 0 16px;font-size:24px;line-height:32px">Tienes una carpeta nueva</h1>'
    || '<p style="margin:0 0 24px;font-size:16px;line-height:24px">' || q || ' te ha añadido a una carpeta de viaje. Entra con tu usuario para verla.</p>'
    || '<p style="margin:0 0 32px"><a href="' || enlace || '" style="display:inline-block;background:#152022;color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px;padding:16px 24px;border-radius:6px">Ver mis carpetas</a></p>'
    || '<p style="margin:0;font-size:13px;line-height:20px;color:#5a6264">' || pie || '</p></div></div>');
end $$;
revoke all on function public.aviso_carpeta(text, text) from public, anon, authenticated;

create or replace function public.probar_correo(para text) returns text
language plpgsql set search_path = public as $$
begin
  if aviso_carpeta(para, null) then return 'Enviado a Resend. Mira tu correo en un minuto.'; end if;
  return 'Falta la clave de Resend (paso 3).';
end $$;
revoke all on function public.probar_correo(text) from public, anon, authenticated;

-- 3. Cuándo se envía ---------------------------------------------------------------------
-- Registro de avisos, para no repetirlos y que nadie pueda usar Wayfold para llenar un buzón. La web no puede leerlo.
create table if not exists public.avisos (
  folder_id uuid not null references public.folders on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  por uuid not null references auth.users on delete cascade,
  enviado timestamptz not null default now()
);
alter table public.avisos enable row level security;
revoke all on public.avisos from public, anon, authenticated;

create or replace function public.avisar_miembro() returns trigger
language plpgsql security definer set search_path = public as $$
declare correo text; quien text; yo uuid := auth.uid();
begin
  -- quien crea la carpeta o entra con un enlace se añade a sí mismo: no hace falta avisarle
  if yo is null or yo = new.user_id then return new; end if;
  select email into correo from contactos where id = new.user_id and alertas;
  if correo is null then return new; end if;
  delete from avisos where enviado < now() - interval '30 days';
  -- una vez por carpeta, 5 al día por persona avisada y 20 al día por quien añade
  if exists (select 1 from avisos where folder_id = new.folder_id and user_id = new.user_id)
    or (select count(*) from avisos where user_id = new.user_id and enviado > now() - interval '1 day') >= 5
    or (select count(*) from avisos where por = yo and enviado > now() - interval '1 day') >= 20 then return new; end if;
  select usuario into quien from fichas where id = yo;
  if aviso_carpeta(correo, quien) then insert into avisos (folder_id, user_id, por) values (new.folder_id, new.user_id, yo); end if;
  return new;
exception when others then
  raise warning 'aviso de carpeta: %', sqlerrm; -- si el correo falla, la persona se añade igual
  return new;
end $$;
revoke all on function public.avisar_miembro() from public, anon, authenticated;
drop trigger if exists avisar_miembro on public.members;
create trigger avisar_miembro after insert on public.members for each row execute function public.avisar_miembro();
