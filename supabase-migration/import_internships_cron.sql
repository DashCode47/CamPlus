-- =====================================================================
-- CamPlus · Buscar cada día pasantías nuevas en Multitrabajos
-- Requiere job_imports_v1.sql, la función import-internships desplegada
-- y el secreto camplus_cron_secret en Vault (ver reengage_cron.sql).
-- SIN APLICAR (24 dic 2026): Multitrabajos bloquea los servidores de Supabase
-- (403 de Cloudflare). Aplicar solo si dan acceso y {"dryRun": true} responde 200.
-- Todos los días a las 06:15 de Ecuador (11:15 UTC).
-- =====================================================================
select cron.unschedule('camplus-import-internships-daily')
where exists (select 1 from cron.job where jobname = 'camplus-import-internships-daily');

select cron.schedule(
  'camplus-import-internships-daily',
  '15 11 * * *',
  $$
  select net.http_post(
    url := 'https://aypaifpbtykozsurpoyq.supabase.co/functions/v1/import-internships',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'camplus_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  );
  $$
);
