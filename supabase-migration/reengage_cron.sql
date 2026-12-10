-- =====================================================================
-- CamPlus · Programar la notificación semanal para inactivos
-- Requiere: launch_hardening_v1.sql aplicado y la función `reengage`
-- desplegada con el secreto CRON_SECRET.
--
-- El cron se identifica con CRON_SECRET (guardado en Vault), no con la
-- service role key: si ese secreto se filtra, solo sirve para disparar
-- esta notificación.
--
-- Antes de correrlo, guardar el secreto en Vault UNA vez (el mismo valor
-- que `supabase secrets set CRON_SECRET=...`):
--
--   select vault.create_secret('<CRON_SECRET>', 'camplus_cron_secret');
--
-- Se ejecuta los jueves a las 18:00 de Ecuador (23:00 UTC).
-- =====================================================================

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('camplus-reengage-weekly')
where exists (select 1 from cron.job where jobname = 'camplus-reengage-weekly');

select cron.schedule(
  'camplus-reengage-weekly',
  '0 23 * * 4',
  $$
  select net.http_post(
    url := 'https://aypaifpbtykozsurpoyq.supabase.co/functions/v1/reengage',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'camplus_cron_secret')
    ),
    body := '{}'::jsonb
  );
  $$
);

-- Prueba sin enviar nada (muestra a cuántos les llegaría):
-- select net.http_post(
--   url := 'https://aypaifpbtykozsurpoyq.supabase.co/functions/v1/reengage',
--   headers := jsonb_build_object('Content-Type','application/json',
--     'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'camplus_cron_secret')),
--   body := '{"dryRun": true}'::jsonb);
-- select status_code, content from net._http_response order by created desc limit 1;
