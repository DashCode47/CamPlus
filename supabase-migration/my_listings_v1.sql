-- =====================================================================
-- CamPlus · Mis publicaciones y beneficios v1 (etapa 3 de docs/AUDITORIA_UX.md)
-- ---------------------------------------------------------------------
-- 1. Productos: marcar vendido, vencer a los 60 días y renovar.
-- 2. El vendedor edita su anuncio, pero no puede destacarlo ni volver a
--    publicar algo que retiró un administrador.
-- 3. Eventos: cambiar nombre, descripción, categoría o foto vuelve a revisión.
-- 4. Promociones: cómo usarlas y sus condiciones reales.
-- Se puede ejecutar más de una vez.
-- =====================================================================

-- 1. Productos ---------------------------------------------------------
alter table public.products add column if not exists sold_at timestamptz;

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'products' and column_name = 'expires_at'
  ) then
    alter table public.products add column expires_at timestamptz not null default (now() + interval '60 days');
    -- Los anuncios que ya existían no desaparecen de golpe: tienen 30 días para renovarse.
    update public.products set expires_at = greatest(now() + interval '30 days', coalesce("featuredUntil", now()));
  end if;
end $$;

create index if not exists products_listed_idx
  on public.products (created_at desc) where "isActive" and sold_at is null;

-- Todos ven lo que está en venta; el dueño ve siempre lo suyo.
drop policy if exists "Anyone can view active products" on public.products;
create policy "Anyone can view active products" on public.products
  for select using ("isActive" = true and sold_at is null and expires_at > now());
drop policy if exists "Users can view own products" on public.products;
create policy "Users can view own products" on public.products
  for select to authenticated using ("authorId" = (select auth.uid()));

-- 2. Lo que el vendedor no puede tocar -----------------------------------
create or replace function public.protect_product_columns()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (coalesce(auth.role(), 'service_role') in ('service_role', 'supabase_admin') or public.is_admin()) then
    if tg_op = 'INSERT' then
      new."isActive" := true;
      new."isFeatured" := false;
      new."featuredUntil" := null;
      new.created_at := now();
      new.sold_at := null;
    else
      new."isActive" := old."isActive";
      new."isFeatured" := old."isFeatured";
      new."featuredUntil" := old."featuredUntil";
      new."authorId" := old."authorId";
      new.created_at := old.created_at;
    end if;
    new.expires_at := least(coalesce(new.expires_at, now() + interval '60 days'), now() + interval '60 days');
  end if;
  -- Un destacado pagado no vence antes de lo que se pagó.
  if new."isFeatured" and new."featuredUntil" > new.expires_at then
    new.expires_at := new."featuredUntil";
  end if;
  return new;
end;
$$;
revoke all on function public.protect_product_columns() from public, anon, authenticated;

drop trigger if exists protect_product_columns on public.products;
create trigger protect_product_columns
  before insert or update on public.products
  for each row execute function public.protect_product_columns();

-- La vista previa de un enlace compartido tampoco muestra lo vendido o vencido.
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
      where pr.id = p_id and pr."isActive" = true and pr.sold_at is null and pr.expires_at > now();
  end if;
end;
$$;

-- 3. Eventos -------------------------------------------------------------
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
    -- Lo aprobado fue ese contenido: si cambia, se revisa otra vez.
    -- Fecha, hora, lugar y precio se corrigen al instante.
    new.is_acepted := old.is_acepted
      and new.nombre is not distinct from old.nombre
      and new.descripcion is not distinct from old.descripcion
      and new.categoria is not distinct from old.categoria
      and new.imagen is not distinct from old.imagen;
    new.is_featured := old.is_featured;
    new.creado_por := old.creado_por;
  end if;
  return new;
end;
$$;

-- 4. Promociones ----------------------------------------------------------
alter table public.promotions add column if not exists how_to_use text;
alter table public.promotions add column if not exists conditions text;
