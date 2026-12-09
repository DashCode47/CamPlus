-- =====================================================================
-- Retención v2: Confesiones anónimas con moderación incluida
-- ---------------------------------------------------------------------
-- Anonimato: el autor se guarda (para límites, borrar lo propio y
-- abusos), pero la app NUNCA puede leerlo: no hay acceso directo a las
-- tablas; todo pasa por funciones que no devuelven author_id.
-- Moderación:
--   * Filtro de palabras ofensivas y de datos personales (teléfonos,
--     correos, cédulas) antes de publicar.
--   * Máximo 5 confesiones por usuario cada 24 h.
--   * Reportes de usuarios distintos; a los 3 la confesión se oculta sola.
-- =====================================================================

create table if not exists public.confessions (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 3 and 500),
  like_count integer not null default 0,
  report_count integer not null default 0,
  hidden boolean not null default false,
  hidden_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists confessions_feed_idx on public.confessions (created_at desc) where hidden = false;
create index if not exists confessions_author_idx on public.confessions (author_id, created_at desc);

create table if not exists public.confession_likes (
  confession_id uuid not null references public.confessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (confession_id, user_id)
);

create table if not exists public.confession_reports (
  confession_id uuid not null references public.confessions(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('ACOSO', 'ODIO', 'DATOS_PERSONALES', 'SEXUAL', 'SPAM', 'OTRO')),
  created_at timestamptz not null default now(),
  primary key (confession_id, reporter_id)
);

-- RLS on, and no policies: clients cannot touch these tables directly.
alter table public.confessions enable row level security;
alter table public.confession_likes enable row level security;
alter table public.confession_reports enable row level security;
revoke all on public.confessions, public.confession_likes, public.confession_reports from anon, authenticated;

-- ---------------------------------------------------------------------
-- Filtro de contenido
-- ---------------------------------------------------------------------
create or replace function public.confession_content_problem(p_content text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  normalized text := lower(p_content);
begin
  -- Datos personales: teléfonos / cédulas (9+ dígitos seguidos) y correos.
  if normalized ~ '\d[\d\s\-]{7,}\d' then
    return 'No incluyas números de teléfono ni de cédula.';
  end if;
  if normalized ~ '[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}' then
    return 'No incluyas correos electrónicos.';
  end if;
  -- Insultos y acoso (lista base; ampliarla con lo que se reporte).
  if normalized ~ '\m(hijueputa|hijo de puta|hp|malparid[oa]|maric[oó]n|marica|zorra|perra|put[oa]|verga|cabr[oó]n|imb[eé]cil|retrasad[oa]|mongol[oa]|negro de mierda|indio de mierda|longo|cholo de mierda|violar|te voy a matar|suic[ií]date|m[aá]tate)\M' then
    return 'Tu confesión tiene lenguaje ofensivo. Cuéntalo sin insultos.';
  end if;
  return null;
end;
$$;

-- ---------------------------------------------------------------------
-- Feed (sin author_id)
-- ---------------------------------------------------------------------
create or replace function public.get_confession_feed(p_limit integer default 30, p_before timestamptz default null)
returns table (id uuid, content text, like_count integer, created_at timestamptz, liked_by_me boolean, is_mine boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select
    c.id,
    c.content,
    c.like_count,
    c.created_at,
    exists (
      select 1 from public.confession_likes l
      where l.confession_id = c.id and l.user_id = (select auth.uid())
    ) as liked_by_me,
    c.author_id = (select auth.uid()) as is_mine
  from public.confessions c
  where c.hidden = false
    and (p_before is null or c.created_at < p_before)
    and (select auth.uid()) is not null
  order by c.created_at desc
  limit least(greatest(coalesce(p_limit, 30), 1), 50);
$$;

-- ---------------------------------------------------------------------
-- Publicar
-- ---------------------------------------------------------------------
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
  new_id uuid;
begin
  if uid is null then
    raise exception 'Inicia sesión para publicar.';
  end if;
  if char_length(body) < 3 then
    raise exception 'Escribe al menos 3 caracteres.';
  end if;
  if char_length(body) > 500 then
    raise exception 'Máximo 500 caracteres.';
  end if;

  problem := public.confession_content_problem(body);
  if problem is not null then
    raise exception '%', problem;
  end if;

  select count(*) into recent
  from public.confessions
  where author_id = uid and created_at > now() - interval '24 hours';
  if recent >= 5 then
    raise exception 'Llegaste al límite de 5 confesiones por día. Vuelve mañana.';
  end if;

  insert into public.confessions (author_id, content) values (uid, body) returning id into new_id;
  return new_id;
end;
$$;

-- ---------------------------------------------------------------------
-- Me gusta (alternar)
-- ---------------------------------------------------------------------
create or replace function public.toggle_confession_like(p_id uuid)
returns table (liked boolean, like_count integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  removed integer;
begin
  if uid is null then
    raise exception 'Inicia sesión.';
  end if;
  if not exists (select 1 from public.confessions c where c.id = p_id and c.hidden = false) then
    raise exception 'Esta confesión ya no está disponible.';
  end if;

  delete from public.confession_likes l where l.confession_id = p_id and l.user_id = uid;
  get diagnostics removed = row_count;

  if removed > 0 then
    update public.confessions c set like_count = greatest(c.like_count - 1, 0) where c.id = p_id;
  else
    insert into public.confession_likes (confession_id, user_id) values (p_id, uid);
    update public.confessions c set like_count = c.like_count + 1 where c.id = p_id;
  end if;

  return query select removed = 0, c.like_count from public.confessions c where c.id = p_id;
end;
$$;

-- ---------------------------------------------------------------------
-- Reportar: se oculta sola con 3 reportes de personas distintas
-- ---------------------------------------------------------------------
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
  if uid is null then
    raise exception 'Inicia sesión.';
  end if;
  if exists (select 1 from public.confessions c where c.id = p_id and c.author_id = uid) then
    raise exception 'No puedes reportar tu propia confesión. Puedes borrarla.';
  end if;

  insert into public.confession_reports (confession_id, reporter_id, reason)
  values (p_id, uid, p_reason)
  on conflict do nothing;
  get diagnostics inserted = row_count;

  if inserted = 0 then
    return false; -- ya la había reportado
  end if;

  update public.confessions c
  set report_count = c.report_count + 1,
      hidden = c.hidden or c.report_count + 1 >= 3,
      hidden_at = case when not c.hidden and c.report_count + 1 >= 3 then now() else c.hidden_at end
  where c.id = p_id
  returning c.report_count into reports;

  return coalesce(reports, 0) >= 3;
end;
$$;

-- ---------------------------------------------------------------------
-- Borrar la propia
-- ---------------------------------------------------------------------
create or replace function public.delete_my_confession(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.confessions c where c.id = p_id and c.author_id = auth.uid();
  if not found then
    raise exception 'No se pudo borrar.';
  end if;
end;
$$;

-- Solo usuarios con sesión pueden llamar a las funciones.
revoke all on function public.get_confession_feed(integer, timestamptz) from public, anon;
revoke all on function public.post_confession(text) from public, anon;
revoke all on function public.toggle_confession_like(uuid) from public, anon;
revoke all on function public.report_confession(uuid, text) from public, anon;
revoke all on function public.delete_my_confession(uuid) from public, anon;
revoke all on function public.confession_content_problem(text) from public, anon, authenticated;

grant execute on function public.get_confession_feed(integer, timestamptz) to authenticated;
grant execute on function public.post_confession(text) to authenticated;
grant execute on function public.toggle_confession_like(uuid) to authenticated;
grant execute on function public.report_confession(uuid, text) to authenticated;
grant execute on function public.delete_my_confession(uuid) to authenticated;
