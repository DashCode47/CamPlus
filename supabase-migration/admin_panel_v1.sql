-- =====================================================================
-- CamPlus — Panel de administración v1
-- ---------------------------------------------------------------------
-- * admins: quién entra al panel web (se agrega el primero a mano).
-- * user_bans: usuarios bloqueados. Un bloqueado:
--     - no puede crear ni editar contenido (lo impide la base con triggers),
--     - no puede iniciar sesión (banned_until en auth.users),
--     - y la app lo saca al abrir (lee su fila en user_bans).
-- * admin_audit_log: registro de cada acción hecha desde el panel.
-- * Los admins pueden leer y editar todo el contenido (políticas RLS
--   adicionales; no se tocan las políticas existentes de los estudiantes).
-- * Los admins también son moderadores de confesiones. Las confesiones
--   siguen siendo anónimas también para los admins.
-- * Corrige user_push_tokens: se podía leer sin sesión.
-- Idempotente: se puede ejecutar más de una vez.
--
-- Primer admin (desde el SQL editor de Supabase):
--   insert into public.admins (user_id)
--   select id from auth.users where email = 'tu-correo@ejemplo.com';
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Admins
-- ---------------------------------------------------------------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()));
$$;

-- Los admins también moderan confesiones.
create or replace function public.is_moderator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.moderators m where m.user_id = (select auth.uid()))
      or exists (select 1 from public.admins a where a.user_id = (select auth.uid()));
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------------
-- 2. Registro de acciones del panel
-- ---------------------------------------------------------------------
create table if not exists public.admin_audit_log (
  id bigserial primary key,
  admin_id uuid references auth.users(id) on delete set null default auth.uid(),
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists admin_audit_log_created_idx on public.admin_audit_log (created_at desc);
create index if not exists admin_audit_log_entity_idx on public.admin_audit_log (entity_type, entity_id);
alter table public.admin_audit_log enable row level security;
revoke all on public.admin_audit_log from anon, authenticated;

create or replace function public.admin_log(
  p_action text, p_entity_type text, p_entity_id text default null, p_details jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_moderator() then
    raise exception 'Solo administradores.';
  end if;
  insert into public.admin_audit_log (admin_id, action, entity_type, entity_id, details)
  values (auth.uid(), p_action, p_entity_type, p_entity_id, coalesce(p_details, '{}'::jsonb));
end;
$$;

create or replace function public.admin_get_audit_log(p_limit integer default 100, p_before timestamptz default null)
returns table (
  id bigint, admin_id uuid, admin_name text, admin_email text,
  action text, entity_type text, entity_id text, details jsonb, created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'Solo administradores.'; end if;
  return query
  select l.id, l.admin_id, p.full_name::text, u.email::text,
         l.action, l.entity_type, l.entity_id, l.details, l.created_at
  from public.admin_audit_log l
  left join auth.users u on u.id = l.admin_id
  left join public.profiles p on p.id = l.admin_id
  where p_before is null or l.created_at < p_before
  order by l.created_at desc
  limit least(greatest(coalesce(p_limit, 100), 1), 500);
end;
$$;

-- ---------------------------------------------------------------------
-- 3. Bloqueos
-- ---------------------------------------------------------------------
create table if not exists public.user_bans (
  user_id uuid primary key references auth.users(id) on delete cascade,
  reason text not null,
  banned_until timestamptz,          -- null = indefinido
  banned_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.user_bans enable row level security;
revoke all on public.user_bans from anon, authenticated;
grant select on public.user_bans to authenticated;

-- Cada usuario puede ver su propio bloqueo (la app lo usa para avisarle).
drop policy if exists user_bans_select_own on public.user_bans;
create policy user_bans_select_own on public.user_bans
  for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.is_banned(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_bans b
    where b.user_id = p_user and (b.banned_until is null or b.banned_until > now())
  );
$$;
revoke all on function public.is_banned(uuid) from public, anon, authenticated;

-- Trigger: un usuario bloqueado no puede crear ni editar contenido,
-- aunque todavía tenga una sesión abierta.
create or replace function public.block_banned_writes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is not null and public.is_banned(uid) then
    raise exception 'Tu cuenta está suspendida.' using errcode = '42501';
  end if;
  return coalesce(new, old);
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'events', 'event_attendees', 'plans', 'plan_participants', 'plan_chat_messages',
    'products', 'product_favorites', 'trips', 'trip_requests', 'trip_ratings',
    'confessions', 'confession_likes', 'confession_reports'
  ] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists block_banned_writes on public.%I', t);
      execute format(
        'create trigger block_banned_writes before insert or update on public.%I
           for each row execute function public.block_banned_writes()', t);
    end if;
  end loop;
end $$;

-- Bloquear. p_days null = indefinido. Devuelve si también se bloqueó el inicio de sesión.
create or replace function public.admin_ban_user(p_user uuid, p_reason text, p_days integer default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_until timestamptz := case when p_days is null then null else now() + make_interval(days => p_days) end;
  v_login_blocked boolean := true;
begin
  if not public.is_admin() then raise exception 'Solo administradores.'; end if;
  if p_user = auth.uid() then raise exception 'No puedes bloquearte a ti mismo.'; end if;
  if exists (select 1 from public.admins a where a.user_id = p_user) then
    raise exception 'Primero quita el rol de admin a este usuario.';
  end if;
  if coalesce(btrim(p_reason), '') = '' then raise exception 'Escribe el motivo.'; end if;
  if p_days is not null and p_days < 1 then raise exception 'Duración no válida.'; end if;

  insert into public.user_bans (user_id, reason, banned_until, banned_by)
  values (p_user, btrim(p_reason), v_until, auth.uid())
  on conflict (user_id) do update
    set reason = excluded.reason, banned_until = excluded.banned_until,
        banned_by = excluded.banned_by, created_at = now();

  -- Bloquea también el inicio de sesión. Si el rol no puede escribir en
  -- auth.users, el bloqueo de contenido y el aviso en la app siguen valiendo.
  begin
    update auth.users
    set banned_until = coalesce(v_until, now() + interval '100 years')
    where id = p_user;
  exception when others then
    v_login_blocked := false;
  end;

  insert into public.admin_audit_log (admin_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'BAN', 'USER', p_user::text,
          jsonb_build_object('reason', btrim(p_reason), 'days', p_days, 'login_blocked', v_login_blocked));

  return jsonb_build_object('banned_until', v_until, 'login_blocked', v_login_blocked);
end;
$$;

create or replace function public.admin_unban_user(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'Solo administradores.'; end if;
  delete from public.user_bans where user_id = p_user;
  begin
    update auth.users set banned_until = null where id = p_user;
  exception when others then
    null;
  end;
  insert into public.admin_audit_log (admin_id, action, entity_type, entity_id)
  values (auth.uid(), 'UNBAN', 'USER', p_user::text);
end;
$$;

-- ---------------------------------------------------------------------
-- 4. Roles (admin / moderador)
-- ---------------------------------------------------------------------
create or replace function public.admin_set_role(p_user uuid, p_role text, p_enabled boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'Solo administradores.'; end if;
  if p_role not in ('ADMIN', 'MODERATOR') then raise exception 'Rol no válido.'; end if;
  if p_role = 'ADMIN' and not p_enabled and p_user = auth.uid() then
    raise exception 'No puedes quitarte tu propio rol de admin.';
  end if;

  if p_role = 'ADMIN' then
    if p_enabled then
      if public.is_banned(p_user) then raise exception 'Primero desbloquea a este usuario.'; end if;
      insert into public.admins (user_id) values (p_user) on conflict do nothing;
    else
      delete from public.admins where user_id = p_user;
    end if;
  else
    if p_enabled then
      insert into public.moderators (user_id) values (p_user) on conflict do nothing;
    else
      delete from public.moderators where user_id = p_user;
    end if;
  end if;

  insert into public.admin_audit_log (admin_id, action, entity_type, entity_id, details)
  values (auth.uid(), case when p_enabled then 'GRANT_ROLE' else 'REVOKE_ROLE' end,
          'USER', p_user::text, jsonb_build_object('role', p_role));
end;
$$;

-- Rol del usuario actual, para el panel.
create or replace function public.admin_my_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (select 1 from public.admins a where a.user_id = (select auth.uid())) then 'ADMIN'
    when exists (select 1 from public.moderators m where m.user_id = (select auth.uid())) then 'MODERATOR'
    else null
  end;
$$;

-- ---------------------------------------------------------------------
-- 5. Usuarios (con datos de auth.users, que la API no expone)
-- ---------------------------------------------------------------------
create or replace function public.admin_list_users(
  p_search text default null,
  p_filter text default 'ALL',     -- ALL | BANNED | ADMINS | MODERATORS | PREMIUM
  p_limit integer default 50,
  p_offset integer default 0,
  p_user uuid default null          -- para pedir uno solo
)
returns table (
  id uuid, email text, full_name text, career text, avatar_url text,
  created_at timestamptz, last_sign_in_at timestamptz,
  is_admin boolean, is_moderator boolean, is_premium boolean, premium_until timestamptz,
  ban_reason text, banned_until timestamptz, banned_at timestamptz, is_banned boolean,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  q text := nullif(btrim(coalesce(p_search, '')), '');
begin
  if not public.is_admin() then raise exception 'Solo administradores.'; end if;

  return query
  select
    u.id, u.email::text, p.full_name::text, p.career::text, p.avatar_url::text,
    u.created_at, u.last_sign_in_at,
    (a.user_id is not null), (m.user_id is not null),
    coalesce(p.is_premium, false), p.premium_until,
    b.reason, b.banned_until, b.created_at,
    (b.user_id is not null and (b.banned_until is null or b.banned_until > now())),
    count(*) over ()
  from auth.users u
  left join public.profiles p on p.id = u.id
  left join public.admins a on a.user_id = u.id
  left join public.moderators m on m.user_id = u.id
  left join public.user_bans b on b.user_id = u.id
  where (p_user is null or u.id = p_user)
    and (q is null
         or u.email ilike '%' || q || '%'
         or p.full_name ilike '%' || q || '%'
         or p.career ilike '%' || q || '%')
    and case coalesce(p_filter, 'ALL')
      when 'BANNED' then b.user_id is not null and (b.banned_until is null or b.banned_until > now())
      when 'ADMINS' then a.user_id is not null
      when 'MODERATORS' then m.user_id is not null
      when 'PREMIUM' then coalesce(p.is_premium, false)
      else true
    end
  order by u.created_at desc
  limit least(greatest(coalesce(p_limit, 50), 1), 200)
  offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

-- ---------------------------------------------------------------------
-- 6. Resumen para el inicio del panel
-- ---------------------------------------------------------------------
create or replace function public.admin_dashboard_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  if not public.is_moderator() then raise exception 'Solo administradores.'; end if;

  select jsonb_build_object(
    'users_total',          (select count(*) from auth.users),
    'users_new_7d',         (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'users_active_7d',      (select count(*) from auth.users where last_sign_in_at > now() - interval '7 days'),
    'users_banned',         (select count(*) from public.user_bans where banned_until is null or banned_until > now()),
    'events_pending',       (select count(*) from public.events
                              where coalesce(is_acepted, false) = false
                                and coalesce(fecha_fin, fecha_inicio) >= now()),
    'events_upcoming',      (select count(*) from public.events
                              where is_acepted = true and coalesce(fecha_fin, fecha_inicio) >= now()),
    'confessions_pending',  (select count(*) from public.confessions where report_count > 0 and review_action is null),
    'confessions_7d',       (select count(*) from public.confessions where created_at > now() - interval '7 days'),
    'establishments_active',(select count(*) from public.establishments where "isActive"),
    'establishments_featured', (select count(*) from public.establishments
                              where "isFeatured" and ("featuredUntil" is null or "featuredUntil" > now())),
    'promotions_active',    (select count(*) from public.promotions
                              where is_active and "startDate" <= now() and "endDate" > now()),
    'promotions_expired_on',(select count(*) from public.promotions where is_active and "endDate" <= now()),
    'banners_active',       (select count(*) from public.banner
                              where "isActive" and ("startsAt" is null or "startsAt" <= now())
                                and ("endsAt" is null or "endsAt" > now())),
    'jobs_active',          (select count(*) from public.job_postings
                              where is_active and (expires_at is null or expires_at > now())),
    'products_active',      (select count(*) from public.products where "isActive"),
    'plans_upcoming',       (select count(*) from public.plans where status = 'ACTIVE' and date >= current_date),
    'engagement_30d',       (select jsonb_build_object(
                                'impressions', count(*) filter (where event_type = 'IMPRESSION'),
                                'clicks',      count(*) filter (where event_type = 'CLICK'),
                                'contacts',    count(*) filter (where event_type = 'CONTACT'))
                              from public.engagement_events where created_at > now() - interval '30 days')
  ) into result;

  return result;
end;
$$;

-- Nuevos usuarios por día (para el gráfico del inicio).
create or replace function public.admin_signups_by_day(p_days integer default 30)
returns table (day date, signups bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'Solo administradores.'; end if;
  return query
  select d::date, count(u.id)
  from generate_series(current_date - (least(greatest(p_days, 1), 365) - 1), current_date, interval '1 day') d
  left join auth.users u on u.created_at::date = d::date
  group by d
  order by d;
end;
$$;

-- ---------------------------------------------------------------------
-- 7. Métricas para negocios
-- ---------------------------------------------------------------------
create or replace function public.admin_engagement(p_days integer default 30, p_entity_type text default null)
returns table (
  entity_type text, entity_id text,
  impressions bigint, clicks bigint, contacts bigint, unique_users bigint, ctr_percent numeric
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'Solo administradores.'; end if;
  return query
  select
    e.entity_type, e.entity_id,
    count(*) filter (where e.event_type = 'IMPRESSION'),
    count(*) filter (where e.event_type = 'CLICK'),
    count(*) filter (where e.event_type = 'CONTACT'),
    count(distinct e.user_id),
    round(100.0 * count(*) filter (where e.event_type = 'CLICK')
          / nullif(count(*) filter (where e.event_type = 'IMPRESSION'), 0), 2)
  from public.engagement_events e
  where e.created_at > now() - make_interval(days => least(greatest(coalesce(p_days, 30), 1), 365))
    and (p_entity_type is null or e.entity_type = p_entity_type)
  group by e.entity_type, e.entity_id
  order by 3 desc;
end;
$$;

-- ---------------------------------------------------------------------
-- 8. Permisos de las funciones
-- ---------------------------------------------------------------------
revoke all on function public.admin_log(text, text, text, jsonb) from public, anon;
revoke all on function public.admin_get_audit_log(integer, timestamptz) from public, anon;
revoke all on function public.admin_ban_user(uuid, text, integer) from public, anon;
revoke all on function public.admin_unban_user(uuid) from public, anon;
revoke all on function public.admin_set_role(uuid, text, boolean) from public, anon;
revoke all on function public.admin_my_role() from public, anon;
revoke all on function public.admin_list_users(text, text, integer, integer, uuid) from public, anon;
revoke all on function public.admin_dashboard_stats() from public, anon;
revoke all on function public.admin_signups_by_day(integer) from public, anon;
revoke all on function public.admin_engagement(integer, text) from public, anon;
revoke all on function public.block_banned_writes() from public, anon, authenticated;

grant execute on function public.admin_log(text, text, text, jsonb) to authenticated;
grant execute on function public.admin_get_audit_log(integer, timestamptz) to authenticated;
grant execute on function public.admin_ban_user(uuid, text, integer) to authenticated;
grant execute on function public.admin_unban_user(uuid) to authenticated;
grant execute on function public.admin_set_role(uuid, text, boolean) to authenticated;
grant execute on function public.admin_my_role() to authenticated;
grant execute on function public.admin_list_users(text, text, integer, integer, uuid) to authenticated;
grant execute on function public.admin_dashboard_stats() to authenticated;
grant execute on function public.admin_signups_by_day(integer) to authenticated;
grant execute on function public.admin_engagement(integer, text) to authenticated;

-- ---------------------------------------------------------------------
-- 9. Los admins pueden leer y editar el contenido
-- ---------------------------------------------------------------------
-- Política adicional (las políticas se suman con OR): no cambia lo que
-- puede hacer un estudiante.
do $$
declare
  t text;
begin
  foreach t in array array[
    'events', 'event_attendees', 'establishments', 'promotions', 'banner',
    'products', 'job_postings', 'plans', 'plan_participants', 'plan_chat_messages',
    'trips', 'trip_requests', 'trip_ratings', 'profiles'
  ] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop policy if exists %I on public.%I', 'admin_all_' || t, t);
      execute format(
        'create policy %I on public.%I for all to authenticated
           using ((select public.is_admin())) with check ((select public.is_admin()))',
        'admin_all_' || t, t);
    end if;
  end loop;
end $$;

-- job_postings se creó sin permisos de escritura para la app.
grant select, insert, update, delete on public.job_postings to authenticated;

-- ---------------------------------------------------------------------
-- 10. Imágenes subidas desde el panel (banners, negocios, empleos)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('admin-media', 'admin-media', true)
on conflict (id) do nothing;

drop policy if exists admin_media_insert on storage.objects;
create policy admin_media_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'admin-media' and (select public.is_admin()));

drop policy if exists admin_media_update on storage.objects;
create policy admin_media_update on storage.objects
  for update to authenticated
  using (bucket_id = 'admin-media' and (select public.is_admin()));

drop policy if exists admin_media_delete on storage.objects;
create policy admin_media_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'admin-media' and (select public.is_admin()));

-- ---------------------------------------------------------------------
-- 11. Fix de seguridad: user_push_tokens se podía leer sin sesión.
-- ---------------------------------------------------------------------
-- Cada usuario solo ve y maneja sus propios tokens. La función send-push
-- usa service_role y no depende de estas políticas.
alter table public.user_push_tokens enable row level security;
revoke all on public.user_push_tokens from anon;

do $$
declare
  pol record;
begin
  for pol in
    select policyname from pg_policies where schemaname = 'public' and tablename = 'user_push_tokens'
  loop
    execute format('drop policy %I on public.user_push_tokens', pol.policyname);
  end loop;
end $$;

create policy user_push_tokens_select_own on public.user_push_tokens
  for select to authenticated using (user_id = (select auth.uid()));
create policy user_push_tokens_insert_own on public.user_push_tokens
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy user_push_tokens_update_own on public.user_push_tokens
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy user_push_tokens_delete_own on public.user_push_tokens
  for delete to authenticated using (user_id = (select auth.uid()));
