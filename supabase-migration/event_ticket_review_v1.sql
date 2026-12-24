-- Enlace de entradas: cambiarlo manda el evento a revisión.
--
-- Aplicada el 24 de diciembre de 2026.
--
-- Antes, el dueño de un evento aprobado podía cambiar ticket_url (por la API,
-- no desde la app) sin que nadie lo revisara. Reemplaza la función creada en
-- my_listings_v1.sql; lo único nuevo es la línea de ticket_url. El trigger
-- (launch_hardening_v1.sql) no cambia. Se puede ejecutar más de una vez.
--
-- Los administradores siguen poniendo el enlace desde el panel sin perder la aprobación.

begin;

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
      and new.imagen is not distinct from old.imagen
      and new.ticket_url is not distinct from old.ticket_url;
    new.is_featured := old.is_featured;
    new.creado_por := old.creado_por;
  end if;
  return new;
end;
$$;

commit;

-- Comprobar: las dos columnas deben salir en true.
select
  pg_get_functiondef('public.protect_event_review_columns()'::regprocedure) like '%new.ticket_url%' as revisa_enlace,
  exists (
    select 1 from pg_trigger
    where tgrelid = 'public.events'::regclass
      and tgname = 'protect_event_review_columns'
      and tgenabled <> 'D'
  ) as trigger_activo;
