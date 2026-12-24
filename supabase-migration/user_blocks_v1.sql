-- =====================================================================
-- CamPlus · Bloquear personas v1
-- ---------------------------------------------------------------------
-- Un estudiante bloquea a otro: ninguno ve los anuncios, eventos, planes,
-- viajes ni comentarios del otro, ni puede sumarse a lo suyo.
--   · Si ya van juntos en un plan o viaje, ese sigue visible.
--   · Las confesiones NO cambian: si desaparecieran, se sabría quién las escribió.
--   · Quien administra lo ve todo, así que no puede bloquear.
--   · Nadie puede saber quién lo bloqueó.
-- Se puede ejecutar más de una vez.
-- =====================================================================

begin;

create table if not exists public.user_blocks (
  blocker_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index if not exists user_blocks_blocked_idx on public.user_blocks (blocked_id);

alter table public.user_blocks enable row level security;
revoke all on public.user_blocks from anon, authenticated;
grant select, delete on public.user_blocks to authenticated;

drop policy if exists user_blocks_select_own on public.user_blocks;
create policy user_blocks_select_own on public.user_blocks
  for select to authenticated using (blocker_id = (select auth.uid()));
drop policy if exists user_blocks_delete_own on public.user_blocks;
create policy user_blocks_delete_own on public.user_blocks
  for delete to authenticated using (blocker_id = (select auth.uid()));

create or replace function public.block_user(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Inicia sesión.'; end if;
  if p_user = auth.uid() then raise exception 'No puedes bloquearte.'; end if;
  if public.is_admin() then
    raise exception 'Tu cuenta administra CamPlus y necesita ver todo. Desde el panel puedes suspender a esta persona.';
  end if;
  if not exists (select 1 from public.profiles p where p.id = p_user) then
    raise exception 'Esta cuenta ya no existe.';
  end if;
  insert into public.user_blocks (blocker_id, blocked_id) values (auth.uid(), p_user)
  on conflict do nothing;
end;
$$;
revoke all on function public.block_user(uuid) from public, anon;
grant execute on function public.block_user(uuid) to authenticated;

-- Fuera de `public` para que la API no las exponga: la primera diría quién te bloqueó.
create schema if not exists private;
grant usage on schema private to anon, authenticated;

-- Personas que bloqueé o que me bloquearon.
create or replace function private.blocked_with_me()
returns uuid[]
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when auth.uid() is null or public.is_admin() then '{}'::uuid[]
    else coalesce((
      select array_agg(case when b.blocker_id = auth.uid() then b.blocked_id else b.blocker_id end)
      from public.user_blocks b
      where auth.uid() in (b.blocker_id, b.blocked_id)
    ), '{}'::uuid[])
  end;
$$;

create or replace function private.i_am_in_plan(p_plan uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.plan_participants pp
    where pp.plan_id = p_plan and pp.user_id = auth.uid() and pp.left_at is null and pp.status = 'APPROVED'
  );
$$;

create or replace function private.i_am_in_trip(p_trip uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.trip_requests r
    where r.trip_id = p_trip and r.passenger_id = auth.uid() and r.status = 'ACCEPTED'
  );
$$;

revoke all on function private.blocked_with_me(), private.i_am_in_plan(uuid), private.i_am_in_trip(uuid) from public;
grant execute on function private.blocked_with_me(), private.i_am_in_plan(uuid), private.i_am_in_trip(uuid) to anon, authenticated;

-- "restrictive": se suman a las reglas que ya existen, no las reemplazan.
-- "is not true": una publicación sin autor se sigue viendo.
drop policy if exists products_hide_blocked on public.products;
create policy products_hide_blocked on public.products as restrictive for select
  using (("authorId" = any ((select private.blocked_with_me())::uuid[])) is not true);

drop policy if exists events_hide_blocked on public.events;
create policy events_hide_blocked on public.events as restrictive for select
  using ((creado_por = any ((select private.blocked_with_me())::uuid[])) is not true);

drop policy if exists plans_hide_blocked on public.plans;
create policy plans_hide_blocked on public.plans as restrictive for select
  using ((creator_id = any ((select private.blocked_with_me())::uuid[])) is not true or private.i_am_in_plan(id));

drop policy if exists trips_hide_blocked on public.trips;
create policy trips_hide_blocked on public.trips as restrictive for select
  using ((driver_id = any ((select private.blocked_with_me())::uuid[])) is not true or private.i_am_in_trip(id));

drop policy if exists plan_chat_messages_hide_blocked on public.plan_chat_messages;
create policy plan_chat_messages_hide_blocked on public.plan_chat_messages as restrictive for select
  using ((sender_id = any ((select private.blocked_with_me())::uuid[])) is not true);

-- Pedir puesto exige poder ver el viaje. Unirse a un plan ya exigía verlo.
drop policy if exists trip_requests_need_visible_trip on public.trip_requests;
create policy trip_requests_need_visible_trip on public.trip_requests as restrictive for insert
  with check (exists (select 1 from public.trips t where t.id = trip_id));

commit;

-- Comprobar: 6 reglas y la tabla protegida.
select
  (select count(*) from pg_policies where schemaname = 'public'
     and (policyname like '%\_hide\_blocked' or policyname = 'trip_requests_need_visible_trip')) as reglas,
  (select relrowsecurity from pg_class where oid = 'public.user_blocks'::regclass) as tabla_protegida;
