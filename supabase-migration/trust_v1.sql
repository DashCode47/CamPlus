-- =====================================================================
-- CamPlus · Confianza v1 (críticos de docs/AUDITORIA_UX.md)
-- ---------------------------------------------------------------------
-- 1. Eliminar la propia cuenta desde la app (lo exige Apple).
-- 2. Reportar productos, eventos, planes y viajes, y revisarlos en el panel.
-- Se puede ejecutar más de una vez.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Eliminar cuenta
-- ---------------------------------------------------------------------
-- Todo lo del estudiante se borra en cascada desde auth.users. Esta llave era
-- la única sin cascada y podía impedirlo si tenía productos publicados.
alter table public.products drop constraint if exists "Product_authorId_profiles_fkey";
alter table public.products add constraint "Product_authorId_profiles_fkey"
  foreign key ("authorId") references public.profiles(id) on delete cascade;

-- La app pregunta esto antes de borrar las fotos, para no dejar nada a medias.
create or replace function public.can_delete_my_account()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Inicia sesión.';
  end if;
  -- Evita dejar el panel sin administradores por accidente.
  if public.is_admin() then
    raise exception 'Tu cuenta administra CamPlus. Pide a otro administrador que te quite el rol antes de eliminarla.';
  end if;
end;
$$;

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.can_delete_my_account();
  delete from auth.users u where u.id = auth.uid();
end;
$$;

-- ---------------------------------------------------------------------
-- 2. Reportes de contenido (las confesiones tienen los suyos)
-- ---------------------------------------------------------------------
create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  target_type text not null check (target_type in ('PRODUCT', 'EVENT', 'PLAN', 'TRIP')),
  target_id uuid not null,
  -- Copia del título: se entiende el reporte aunque borren la publicación.
  target_title text not null,
  owner_id uuid references auth.users(id) on delete set null,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('ESTAFA', 'ACOSO', 'ODIO', 'DATOS_PERSONALES', 'SEXUAL', 'PELIGROSO', 'SPAM', 'OTRO')),
  created_at timestamptz not null default now(),
  resolution text check (resolution in ('KEEP', 'REMOVE')),
  resolved_at timestamptz,
  resolved_by uuid references auth.users(id) on delete set null,
  unique (target_type, target_id, reporter_id)
);
create index if not exists content_reports_pending_idx
  on public.content_reports (created_at desc) where resolution is null;
create index if not exists content_reports_reporter_idx on public.content_reports (reporter_id, created_at desc);
create index if not exists content_reports_owner_idx on public.content_reports (owner_id);

-- Solo se usa por las funciones de abajo: nadie ve quién reportó.
alter table public.content_reports enable row level security;
revoke all on public.content_reports from anon, authenticated;

-- true: reporte nuevo. false: ya lo había reportado.
create or replace function public.report_content(p_type text, p_id uuid, p_reason text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  v_title text;
  v_owner uuid;
  inserted integer;
begin
  if uid is null then raise exception 'Inicia sesión.'; end if;

  if p_type = 'PRODUCT' then
    select p.title, p."authorId" into v_title, v_owner from public.products p where p.id = p_id;
  elsif p_type = 'EVENT' then
    select e.nombre, e.creado_por into v_title, v_owner from public.events e where e.id = p_id;
  elsif p_type = 'PLAN' then
    select p.title, p.creator_id into v_title, v_owner from public.plans p where p.id = p_id;
  elsif p_type = 'TRIP' then
    select t.origin || ' → ' || t.destination, t.driver_id into v_title, v_owner from public.trips t where t.id = p_id;
  end if;

  if v_title is null then raise exception 'Esta publicación ya no existe.'; end if;
  if v_owner = uid then raise exception 'No puedes reportar tu propia publicación.'; end if;
  if (select count(*) from public.content_reports r
      where r.reporter_id = uid and r.created_at > now() - interval '1 day') >= 30 then
    raise exception 'Llegaste al límite de reportes por hoy.';
  end if;

  insert into public.content_reports (target_type, target_id, target_title, owner_id, reporter_id, reason)
  values (p_type, p_id, v_title, v_owner, uid, p_reason)
  on conflict (target_type, target_id, reporter_id) do nothing;
  get diagnostics inserted = row_count;
  return inserted > 0;
end;
$$;

-- Cola del panel: un renglón por publicación, sin decir quién reportó.
create or replace function public.admin_get_reports(p_status text default 'PENDING')
returns table (
  target_type text, target_id uuid, target_title text,
  owner_id uuid, owner_name text,
  report_count bigint, reasons jsonb,
  last_reported_at timestamptz, resolution text, resolved_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'Solo administradores.'; end if;
  return query
  with r as (
    select * from public.content_reports c
    where (p_status = 'REVIEWED') = (c.resolution is not null)
  ), por_motivo as (
    select r.target_type, r.target_id, r.resolution, jsonb_object_agg(r.reason, r.n) as reasons
    from (
      select r.target_type, r.target_id, r.resolution, r.reason, count(*) as n
      from r group by 1, 2, 3, 4
    ) r group by 1, 2, 3
  ), grupos as (
    select r.target_type, r.target_id, r.resolution,
           (array_agg(r.target_title order by r.created_at desc))[1] as title,
           (array_agg(r.owner_id order by r.created_at desc))[1] as owner,
           count(*) as n, max(r.created_at) as last_at, max(r.resolved_at) as done_at
    from r group by 1, 2, 3
  )
  select g.target_type, g.target_id, g.title, g.owner, p.full_name::text,
         g.n, m.reasons, g.last_at, g.resolution, g.done_at
  from grupos g
  join por_motivo m on m.target_type = g.target_type and m.target_id = g.target_id
    and m.resolution is not distinct from g.resolution
  left join public.profiles p on p.id = g.owner
  order by case when p_status = 'REVIEWED' then g.done_at end desc nulls last, g.n desc, g.last_at desc
  limit 200;
end;
$$;

-- KEEP: se descarta. REMOVE: se oculta para todos sin borrar nada.
create or replace function public.admin_resolve_report(p_type text, p_id uuid, p_action text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'Solo administradores.'; end if;
  if p_action not in ('KEEP', 'REMOVE') then raise exception 'Acción no válida.'; end if;

  if p_action = 'REMOVE' then
    if p_type = 'PRODUCT' then
      update public.products p set "isActive" = false where p.id = p_id;
    elsif p_type = 'EVENT' then
      update public.events e set is_acepted = false where e.id = p_id;
    elsif p_type = 'PLAN' then
      -- Un plan que ya pasó no se muestra (y su fecha impide editarlo).
      update public.plans p set status = 'CANCELLED' where p.id = p_id and p.date >= current_date;
    elsif p_type = 'TRIP' then
      update public.trips t set status = 'CANCELLED' where t.id = p_id;
    end if;
  end if;

  update public.content_reports r
  set resolution = p_action, resolved_at = now(), resolved_by = auth.uid()
  where r.target_type = p_type and r.target_id = p_id and r.resolution is null;
  if not found then raise exception 'Este reporte ya fue revisado.'; end if;

  perform public.admin_log(
    case when p_action = 'KEEP' then 'KEEP' else 'HIDE' end, p_type, p_id::text,
    jsonb_build_object('from', 'report'));
end;
$$;

revoke all on function public.can_delete_my_account() from public, anon;
revoke all on function public.delete_my_account() from public, anon;
revoke all on function public.report_content(text, uuid, text) from public, anon;
revoke all on function public.admin_get_reports(text) from public, anon;
revoke all on function public.admin_resolve_report(text, uuid, text) from public, anon;
grant execute on function public.can_delete_my_account() to authenticated;
grant execute on function public.delete_my_account() to authenticated;
grant execute on function public.report_content(text, uuid, text) to authenticated;
grant execute on function public.admin_get_reports(text) to authenticated;
grant execute on function public.admin_resolve_report(text, uuid, text) to authenticated;
