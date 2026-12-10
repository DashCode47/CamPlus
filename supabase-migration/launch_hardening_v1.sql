-- =====================================================================
-- CamPlus · Endurecimiento antes del lanzamiento (v1)
-- Requiere admin_panel_v1.sql aplicado antes (usa public.is_admin()).
-- Se puede correr más de una vez.
--
-- 1. Premium: un estudiante ya no puede darse premium editando su perfil.
-- 2. Eventos: los no aprobados solo los ven su creador y los admins (RLS).
-- 3. push_log: registro y límite de las notificaciones que dispara cada estudiante.
-- 4. Vista previa pública de enlaces compartidos (plan, evento, producto).
-- 5. Última actividad, para las notificaciones de "vuelve a CamPlus".
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Premium protegido
-- ---------------------------------------------------------------------
-- La política "Users can update own profile" deja editar toda la fila.
-- El trigger devuelve is_premium y premium_until a su valor anterior salvo
-- que el cambio venga del servidor (service role / SQL) o de un admin.
create or replace function public.protect_premium_columns()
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
    new.is_premium := false;
    new.premium_until := null;
  else
    new.is_premium := old.is_premium;
    new.premium_until := old.premium_until;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_premium_columns on public.profiles;
create trigger protect_premium_columns
  before insert or update on public.profiles
  for each row execute function public.protect_premium_columns();

-- ---------------------------------------------------------------------
-- 2. Eventos: solo aprobados para los demás
-- ---------------------------------------------------------------------
-- Se borran todas las políticas de lectura de estudiantes (se llamen como
-- se llamen) y queda una sola. Las de admins son FOR ALL y no se tocan.
do $$
declare
  pol record;
begin
  for pol in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'events' and cmd = 'SELECT'
  loop
    execute format('drop policy %I on public.events', pol.policyname);
  end loop;
end $$;

create policy events_select_approved_or_own on public.events
  for select to authenticated
  using (
    is_acepted = true
    or creado_por = (select auth.uid())
    or (select public.is_admin())
  );

-- Un estudiante no puede aprobar ni destacar su propio evento.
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
  else
    new.is_acepted := old.is_acepted;
    new.is_featured := old.is_featured;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_event_review_columns on public.events;
create trigger protect_event_review_columns
  before insert or update on public.events
  for each row execute function public.protect_event_review_columns();

-- ---------------------------------------------------------------------
-- 3. push_log (solo lo usa la función send-push con service role)
-- ---------------------------------------------------------------------
create table if not exists public.push_log (
  id bigserial primary key,
  sender_id uuid references auth.users(id) on delete cascade,
  type text not null,
  target_ids uuid[] not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists push_log_sender_idx on public.push_log (sender_id, created_at desc);
create index if not exists push_log_type_idx on public.push_log (type, created_at desc);
alter table public.push_log enable row level security;
revoke all on public.push_log from anon, authenticated;

-- ---------------------------------------------------------------------
-- 4. Vista previa de enlaces compartidos
-- ---------------------------------------------------------------------
-- La página web de enlaces (links/) la llama sin sesión para armar la
-- vista previa de WhatsApp. Devuelve solo lo que ya es público dentro de
-- la app: nada de participantes, autores, contactos ni descripciones largas.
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
               to_char(e.fecha_inicio at time zone 'America/Guayaquil', 'DD/MM HH24:MI'),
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
      where pr.id = p_id and pr."isActive" = true;
  end if;
end;
$$;

revoke all on function public.share_preview(text, uuid) from public;
grant execute on function public.share_preview(text, uuid) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 5. Última actividad (para recuperar inactivos)
-- ---------------------------------------------------------------------
alter table public.profiles
  add column if not exists last_active_at timestamptz,
  add column if not exists last_reengaged_at timestamptz;

-- La app la llama al abrir (como mucho una vez cada 6 horas). No escribe si
-- ya se marcó hace menos de 6 horas, para no generar escrituras de más.
create or replace function public.touch_last_active()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.profiles
     set last_active_at = now()
   where id = (select auth.uid())
     and (last_active_at is null or last_active_at < now() - interval '6 hours');
$$;

revoke all on function public.touch_last_active() from public, anon;
grant execute on function public.touch_last_active() to authenticated;

create index if not exists profiles_last_active_idx on public.profiles (last_active_at);
