-- =====================================================================
-- CamPlus · Traer cada día los eventos de la web de la ESPE
-- Requiere campus_content_v1.sql, la función import-espe-events desplegada
-- y el secreto camplus_cron_secret en Vault (ver reengage_cron.sql).
-- Todos los días a las 06:00 de Ecuador (11:00 UTC).
-- =====================================================================
select cron.unschedule('camplus-import-espe-daily')
where exists (select 1 from cron.job where jobname = 'camplus-import-espe-daily');

select cron.schedule(
  'camplus-import-espe-daily',
  '0 11 * * *',
  $$
  select net.http_post(
    url := 'https://aypaifpbtykozsurpoyq.supabase.co/functions/v1/import-espe-events',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'camplus_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  );
  $$
);
