-- =====================================================================
-- CamPlus · Contenido de la universidad v1
-- ---------------------------------------------------------------------
-- 1. Eventos traídos de otra web: fuente, enlace y "sin hora".
-- 2. event_imports: qué se trajo ya. Si un administrador borra un evento
--    importado, no vuelve a aparecer.
-- 3. academic_dates: calendario académico (lo edita el panel).
-- La función import-espe-events llena los eventos; todos entran sin aprobar.
-- Se puede ejecutar más de una vez.
-- =====================================================================

begin;

-- 1. Eventos ---------------------------------------------------------------
alter table public.events
  add column if not exists source_name text,
  add column if not exists source_url  text,
  add column if not exists is_all_day  boolean not null default false;

comment on column public.events.source_name is 'Web de donde se trajo (solo el servidor o un admin). Null: lo creó una persona.';
comment on column public.events.is_all_day is 'La fuente no dice la hora: la app no debe mostrar ninguna.';

-- Igual que en event_ticket_review_v1.sql, más las dos líneas de la fuente:
-- un estudiante no puede hacer pasar su evento por uno de la universidad.
create or replace function public.protect_event_review_columns()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(auth.role(), 'service_role') in ('service_role', 'supabase_admin')
     or public.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.is_acepted := false;
    new.is_featured := false;
    new.source_name := null;
    new.source_url := null;
  else
    -- Lo aprobado fue ese contenido: si cambia, se revisa otra vez.
    -- Fecha, hora, lugar y precio se corrigen al instante.
    new.is_acepted := old.is_acepted
      and new.nombre is not distinct from old.nombre
      and new.descripcion is not distinct from old.descripcion
      and new.categoria is not distinct from old.categoria
      and new.imagen is not distinct from old.imagen
      and new.ticket_url is not distinct from old.ticket_url;
    new.is_featured := old.is_featured;
    new.creado_por := old.creado_por;
    new.source_name := old.source_name;
    new.source_url := old.source_url;
  end if;
  return new;
end;
$$;

-- La vista previa de un enlace tampoco inventa la hora (lo demás, igual que en my_listings_v1.sql).
create or replace function public.share_preview(p_kind text, p_id uuid)
returns table (title text, subtitle text, image_url text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_kind = 'plan' then
    return query
      select p.title::text,
             concat_ws(' · ',
               to_char(p.date, 'DD/MM'),
               to_char(p.start_time, 'HH24:MI'),
               nullif(p.location_name, ''))::text,
             null::text
      from public.plans p
      where p.id = p_id and p.status = 'ACTIVE' and p.date >= current_date;
  elsif p_kind = 'event' then
    return query
      select e.nombre::text,
             concat_ws(' · ',
               to_char(e.fecha_inicio at time zone 'America/Guayaquil',
                 case when e.is_all_day then 'DD/MM' else 'DD/MM HH24:MI' end),
               nullif(e.ubicacion, ''))::text,
             e.imagen::text
      from public.events e
      where e.id = p_id and e.is_acepted = true
        and coalesce(e.fecha_fin, e.fecha_inicio) >= now() - interval '1 day';
  elsif p_kind = 'product' then
    return query
      select pr.title::text,
             case
               when coalesce(pr.price, 0) <= 0 then 'Consultar precio'
               else '$' || trim(to_char(pr.price,
                      case when pr.price = trunc(pr.price)
                           then 'FM999,999,999,990'
                           else 'FM999,999,999,990.00' end))
                    || case when pr.category::text = 'HOUSING' then '/mes' else '' end
             end::text,
             pr."imageUrl"::text
      from public.products pr
      where pr.id = p_id and pr."isActive" = true and pr.sold_at is null and pr.expires_at > now();
  end if;
end;
$$;

-- 2. Lo ya importado ---------------------------------------------------------
create table if not exists public.event_imports (
  source      text not null,
  source_id   text not null,
  title       text not null,
  event_id    uuid references public.events(id) on delete set null,
  imported_at timestamptz not null default now(),
  primary key (source, source_id)
);
create index if not exists event_imports_event_idx on public.event_imports (event_id);
alter table public.event_imports enable row level security;
revoke all on public.event_imports from anon, authenticated;
grant all on public.event_imports to service_role;

-- 3. Calendario académico -------------------------------------------------------
create table if not exists public.academic_dates (
  id         uuid primary key default gen_random_uuid(),
  title      text not null check (length(trim(title)) > 0),
  kind       text not null check (kind in ('HOLIDAY', 'BREAK', 'CLASSES', 'TERM', 'GRADES', 'ENROLLMENT', 'GRADUATION')),
  starts_on  date not null,
  ends_on    date not null,
  period     text not null,
  source_url text,
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on),
  unique (period, title)
);
create index if not exists academic_dates_ends_idx on public.academic_dates (ends_on);
alter table public.academic_dates enable row level security;
revoke all on public.academic_dates from anon;
grant select, insert, update, delete on public.academic_dates to authenticated;
grant all on public.academic_dates to service_role;

drop policy if exists academic_dates_read on public.academic_dates;
create policy academic_dates_read on public.academic_dates for select to authenticated using (true);
drop policy if exists admin_all_academic_dates on public.academic_dates;
create policy admin_all_academic_dates on public.academic_dates for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Fechas para estudiantes de modalidad presencial, campus Sangolquí. Copiadas de:
--   SII-2026 (licenciaturas e ingenierías), 22 sep 2026
--   SI-2027, 4 nov 2026
-- Los trámites internos y de docentes se dejaron fuera.
insert into public.academic_dates (period, title, kind, starts_on, ends_on, source_url)
select v.period, v.title, v.kind, v.starts_on::date, v.ends_on::date, 'https://www.espe.edu.ec/calendarios-academicos/'
from (values
  ('SII-2026', 'Vacaciones de Navidad y Año Nuevo',                    'BREAK',      '2026-12-24', '2027-01-01'),
  ('SII-2026', 'Regreso a clases',                                     'CLASSES',    '2027-01-04', '2027-01-04'),
  ('SII-2026', 'Tercer parcial: clases y evaluaciones',                'TERM',       '2027-01-04', '2027-02-05'),
  ('SII-2026', 'Ingreso de notas del tercer parcial',                  'GRADES',     '2027-02-02', '2027-02-12'),
  ('SII-2026', 'Último día de clases',                                 'CLASSES',    '2027-02-05', '2027-02-05'),
  ('SII-2026', 'Feriado de Carnaval',                                  'HOLIDAY',    '2027-02-08', '2027-02-09'),
  ('SII-2026', 'Examen complexivo (UIC)',                              'GRADUATION', '2027-02-10', '2027-02-12'),
  ('SII-2026', 'Defensas de trabajos de titulación (UIC)',             'GRADUATION', '2027-02-10', '2027-02-15'),
  ('SII-2026', 'Receso académico',                                     'BREAK',      '2027-02-10', '2027-03-12'),
  ('SI-2027',  'Último día para pedir participar en la UIC',           'GRADUATION', '2027-02-05', '2027-02-05'),
  ('SI-2027',  'Último día para pedir la actualización de quintil',    'ENROLLMENT', '2027-02-05', '2027-02-05'),
  ('SI-2027',  'Último día para pedir mantener la gratuidad',          'ENROLLMENT', '2027-02-26', '2027-02-26'),
  ('SI-2027',  'Solicitudes por impedimentos académicos y económicos', 'ENROLLMENT', '2027-02-22', '2027-03-05'),
  ('SI-2027',  'Matrícula: segundo nivel en adelante',                 'ENROLLMENT', '2027-03-03', '2027-03-09'),
  ('SI-2027',  'Matrícula: estudiantes nuevos de primer nivel',        'ENROLLMENT', '2027-03-04', '2027-03-08'),
  ('SI-2027',  'Matrícula: repetidores de primer nivel',               'ENROLLMENT', '2027-03-09', '2027-03-09'),
  ('SI-2027',  'Pago por pérdida de gratuidad: segundo nivel en adelante', 'ENROLLMENT', '2027-03-04', '2027-03-14'),
  ('SI-2027',  'Matrícula extraordinaria',                             'ENROLLMENT', '2027-03-11', '2027-03-11'),
  ('SI-2027',  'Solicitudes de matrícula especial',                    'ENROLLMENT', '2027-03-12', '2027-03-15'),
  ('SI-2027',  'Feriado de Viernes Santo',                             'HOLIDAY',    '2027-03-26', '2027-03-26'),
  ('SI-2027',  'Inicio de clases',                                     'CLASSES',    '2027-03-29', '2027-03-29'),
  ('SI-2027',  'Solicitudes de retiro voluntario',                     'ENROLLMENT', '2027-03-29', '2027-04-02'),
  ('SI-2027',  'Primer parcial: clases y evaluaciones',                'TERM',       '2027-03-29', '2027-05-07'),
  ('SI-2027',  'Feriado por el Día del Trabajo',                       'HOLIDAY',    '2027-04-30', '2027-04-30'),
  ('SI-2027',  'Ingreso de notas del primer parcial',                  'GRADES',     '2027-05-04', '2027-05-12'),
  ('SI-2027',  'Segundo parcial: clases y evaluaciones',               'TERM',       '2027-05-10', '2027-06-18'),
  ('SI-2027',  'Feriado por la Batalla de Pichincha',                  'HOLIDAY',    '2027-05-24', '2027-05-24'),
  ('SI-2027',  'Ingreso de notas del segundo parcial',                 'GRADES',     '2027-06-15', '2027-06-23'),
  ('SI-2027',  'Tercer parcial: clases y evaluaciones',                'TERM',       '2027-06-21', '2027-07-30'),
  ('SI-2027',  'Examen de fin de carrera',                             'GRADUATION', '2027-07-05', '2027-07-08'),
  ('SI-2027',  'Ingreso de notas del tercer parcial',                  'GRADES',     '2027-07-27', '2027-08-04'),
  ('SI-2027',  'Último día de clases',                                 'CLASSES',    '2027-07-30', '2027-07-30'),
  ('SI-2027',  'Examen complexivo (UIC)',                              'GRADUATION', '2027-08-02', '2027-08-05'),
  ('SI-2027',  'Defensas de trabajos de titulación (UIC)',             'GRADUATION', '2027-08-02', '2027-08-05'),
  ('SI-2027',  'Feriado por el Primer Grito de la Independencia',      'HOLIDAY',    '2027-08-09', '2027-08-09')
) as v(period, title, kind, starts_on, ends_on)
on conflict (period, title) do nothing;

commit;
