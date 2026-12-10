-- =====================================================================
-- CamPlus · Parche de launch_hardening_v1.sql
-- La vista previa mostraba "$###,###.##" en precios de 1.000.000 o más.
-- Ahora el precio se ve como en la app: sin centavos si es entero,
-- con separador de miles y "/mes" en arriendos.
-- =====================================================================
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
