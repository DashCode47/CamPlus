-- =====================================================================
-- CamPlus · Seguridad infantil v1 (política de Google Play)
-- ---------------------------------------------------------------------
-- Agrega el motivo de reporte MENORES a publicaciones y confesiones.
-- Aplicar DESPUÉS de trust_v1.sql y ANTES de publicar la app que lo usa:
-- sin esto, reportar con ese motivo da error.
-- Se puede ejecutar más de una vez.
-- =====================================================================
begin;

alter table public.content_reports drop constraint if exists content_reports_reason_check;
alter table public.content_reports add constraint content_reports_reason_check
  check (reason in ('ESTAFA', 'ACOSO', 'ODIO', 'DATOS_PERSONALES', 'SEXUAL', 'MENORES', 'PELIGROSO', 'SPAM', 'OTRO'));

alter table public.confession_reports drop constraint if exists confession_reports_reason_check;
alter table public.confession_reports add constraint confession_reports_reason_check
  check (reason in ('ACOSO', 'ODIO', 'DATOS_PERSONALES', 'SEXUAL', 'MENORES', 'SPAM', 'OTRO'));

commit;
