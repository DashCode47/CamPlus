-- =====================================================================
-- Panel de moderación de confesiones
-- ---------------------------------------------------------------------
-- * moderators: quién puede revisar (se agrega a mano desde Supabase).
-- * Los moderadores ven contenido y motivos, NUNCA el autor.
-- * Mantener: vuelve a mostrarse y los reportes se reinician.
--   Eliminar: queda oculta para siempre (se guarda para historial).
-- * Si llegan reportes nuevos a una confesión mantenida, vuelve a la cola.
-- * Strikes: con 3 confesiones eliminadas en 30 días el autor no puede
--   publicar por 7 días. Lo aplica la base de datos sin revelar quién es.
-- =====================================================================

create table if not exists public.moderators (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.moderators enable row level security;
revoke all on public.moderators from anon, authenticated;

alter table public.confessions
  add column if not exists review_action text check (review_action in ('KEEP', 'REMOVE')),
  add column if not exists reviewed_at timestamptz,
  add column if not exists reviewed_by uuid references auth.users(id) on delete set null,
  add column if not exists last_reported_at timestamptz;

create index if not exists confessions_queue_idx on public.confessions (last_reported_at desc)
  where report_count > 0 and review_action is null;

create or replace function public.is_moderator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.moderators m where m.user_id = (select auth.uid()));
$$;

-- Cola: 'PENDING' (reportadas sin revisar) o 'REVIEWED' (historial).
create or replace function public.get_moderation_queue(p_status text default 'PENDING')
returns table (
  id uuid,
  content text,
  like_count integer,
  report_count integer,
  hidden boolean,
  review_action text,
  reviewed_at timestamptz,
  created_at timestamptz,
  last_reported_at timestamptz,
  reasons jsonb
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_moderator() then
    raise exception 'Solo moderadores.';
  end if;

  return query
  select
    c.id, c.content, c.like_count, c.report_count, c.hidden, c.review_action,
    c.reviewed_at, c.created_at, c.last_reported_at,
    coalesce((
      select jsonb_object_agg(r.reason, r.n)
      from (
        select cr.reason, count(*) as n
        from public.confession_reports cr
        where cr.confession_id = c.id
        group by cr.reason
      ) r
    ), '{}'::jsonb) as reasons
  from public.confessions c
  where case
    when p_status = 'REVIEWED' then c.review_action is not null
    else c.report_count > 0 and c.review_action is null
  end
  order by
    case when p_status = 'REVIEWED' then c.reviewed_at end desc nulls last,
    c.hidden desc,              -- primero las que ya se ocultaron solas
    c.report_count desc,
    c.last_reported_at desc
  limit 100;
end;
$$;

create or replace function public.moderate_confession(p_id uuid, p_action text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_moderator() then
    raise exception 'Solo moderadores.';
  end if;
  if p_action not in ('KEEP', 'REMOVE') then
    raise exception 'Acción no válida.';
  end if;

  if p_action = 'KEEP' then
    delete from public.confession_reports cr where cr.confession_id = p_id;
    update public.confessions c
    set hidden = false, hidden_at = null, report_count = 0,
        review_action = 'KEEP', reviewed_at = now(), reviewed_by = auth.uid()
    where c.id = p_id;
  else
    update public.confessions c
    set hidden = true, hidden_at = coalesce(c.hidden_at, now()),
        review_action = 'REMOVE', reviewed_at = now(), reviewed_by = auth.uid()
    where c.id = p_id;
  end if;

  if not found then
    raise exception 'La confesión ya no existe.';
  end if;
end;
$$;

-- Reportar: ahora guarda la fecha y devuelve a la cola lo ya "mantenido".
create or replace function public.report_confession(p_id uuid, p_reason text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  inserted integer;
  reports integer;
begin
  if uid is null then raise exception 'Inicia sesión.'; end if;
  if exists (select 1 from public.confessions c where c.id = p_id and c.author_id = uid) then
    raise exception 'No puedes reportar tu propia confesión. Puedes borrarla.';
  end if;

  insert into public.confession_reports (confession_id, reporter_id, reason)
  values (p_id, uid, p_reason)
  on conflict do nothing;
  get diagnostics inserted = row_count;
  if inserted = 0 then return false; end if;

  update public.confessions c
  set report_count = c.report_count + 1,
      last_reported_at = now(),
      review_action = case when c.review_action = 'REMOVE' then 'REMOVE' end,
      hidden = c.hidden or c.report_count + 1 >= 3,
      hidden_at = case when not c.hidden and c.report_count + 1 >= 3 then now() else c.hidden_at end
  where c.id = p_id
  returning c.report_count into reports;

  return coalesce(reports, 0) >= 3;
end;
$$;

-- Publicar: suma el bloqueo por strikes.
create or replace function public.post_confession(p_content text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  body text := btrim(coalesce(p_content, ''));
  problem text;
  recent integer;
  last_removed timestamptz;
  new_id uuid;
begin
  if uid is null then raise exception 'Inicia sesión para publicar.'; end if;
  if char_length(body) < 3 then raise exception 'Escribe al menos 3 caracteres.'; end if;
  if char_length(body) > 500 then raise exception 'Máximo 500 caracteres.'; end if;

  select max(c.reviewed_at) into last_removed
  from public.confessions c
  where c.author_id = uid and c.review_action = 'REMOVE' and c.reviewed_at > now() - interval '30 days'
  having count(*) >= 3;
  if last_removed is not null and last_removed > now() - interval '7 days' then
    raise exception 'Varias de tus confesiones fueron eliminadas por moderación. Podrás publicar de nuevo en unos días.';
  end if;

  problem := public.confession_content_problem(body);
  if problem is not null then raise exception '%', problem; end if;

  select count(*) into recent from public.confessions where author_id = uid and created_at > now() - interval '24 hours';
  if recent >= 5 then raise exception 'Llegaste al límite de 5 confesiones por día. Vuelve mañana.'; end if;

  insert into public.confessions (author_id, content) values (uid, body) returning id into new_id;
  return new_id;
end;
$$;

revoke all on function public.is_moderator() from public, anon;
revoke all on function public.get_moderation_queue(text) from public, anon;
revoke all on function public.moderate_confession(uuid, text) from public, anon;
grant execute on function public.is_moderator() to authenticated;
grant execute on function public.get_moderation_queue(text) to authenticated;
grant execute on function public.moderate_confession(uuid, text) to authenticated;

-- Para nombrar un moderador (desde el SQL editor de Supabase):
-- insert into public.moderators (user_id) select id from auth.users where email = 'correo@espe.edu.ec';

-- Feed: lo que reportaste no te vuelve a aparecer.
create or replace function public.get_confession_feed(p_limit integer default 30, p_before timestamptz default null)
returns table (id uuid, content text, like_count integer, created_at timestamptz, liked_by_me boolean, is_mine boolean)
language sql stable security definer set search_path = '' as $$
  select c.id, c.content, c.like_count, c.created_at,
    exists (select 1 from public.confession_likes l where l.confession_id = c.id and l.user_id = (select auth.uid())) as liked_by_me,
    c.author_id = (select auth.uid()) as is_mine
  from public.confessions c
  where c.hidden = false
    and (p_before is null or c.created_at < p_before)
    and (select auth.uid()) is not null
    and not exists (select 1 from public.confession_reports r where r.confession_id = c.id and r.reporter_id = (select auth.uid()))
  order by c.created_at desc
  limit least(greatest(coalesce(p_limit, 30), 1), 50);
$$;
