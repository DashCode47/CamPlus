-- =====================================================================
-- CamPlus · Pasantías traídas de otra web v1
-- ---------------------------------------------------------------------
-- 1. job_postings: fuente, enlace y "por aprobar".
-- 2. job_imports: qué se trajo ya y cuándo se vio por última vez. Si un
--    administrador descarta una oferta, no vuelve a aparecer.
-- La función import-internships las trae apagadas (is_active = false), así
-- que un estudiante no las ve hasta que se aprueban en el panel.
-- Se puede ejecutar más de una vez.
-- =====================================================================
begin;

alter table public.job_postings
  add column if not exists source_name  text,
  add column if not exists source_url   text,
  add column if not exists needs_review boolean not null default false;

comment on column public.job_postings.source_name is 'Web de donde se trajo. Null: la cargó un administrador.';
comment on column public.job_postings.needs_review is 'Traída por el robot y sin revisar. Al aprobarla pasa a false.';

create table if not exists public.job_imports (
  source       text not null,
  source_id    text not null,
  title        text not null,
  job_id       uuid references public.job_postings(id) on delete set null,
  imported_at  timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  primary key (source, source_id)
);
create index if not exists job_imports_job_idx on public.job_imports (job_id);
alter table public.job_imports enable row level security;
revoke all on public.job_imports from anon, authenticated;
grant all on public.job_imports to service_role;

commit;
