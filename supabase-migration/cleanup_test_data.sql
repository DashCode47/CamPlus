-- =====================================================================
-- CamPlus · Limpieza de datos de prueba ANTES DEL LANZAMIENTO
--
-- La base de pruebas pasa a ser la de producción. Correr esto el día que
-- se abra a estudiantes reales, no antes (mientras tanto los datos sirven
-- para probar). Revisar primero con los SELECT y luego descomentar.
-- Lista de origen: docs/AVANCES_Y_PENDIENTES.md → "Datos de prueba".
-- =====================================================================

-- 1. Revisar qué se va a borrar ---------------------------------------
select 'clase' as que, id::text, subject as detalle from public.class_schedule where subject ilike '%(PRUEBA)%'
union all
select 'confesion', id::text, left(content, 60) from public.confessions where content ilike '%(PRUEBA)%'
union all
select 'plan', id::text, title from public.plans where title like '[Prueba]%'
union all
select 'viaje', id::text, origin || ' → ' || destination from public.trips where concat(origin, ' ', destination) ilike '%(PRUEBA)%'
union all
select 'empleo', id::text, title from public.job_postings where title ilike '%(PRUEBA)%'
union all
select 'anuncio o arriendo', id::text, title from public.products where title ilike '%(PRUEBA)%'
union all
select 'banner', id::text, coalesce("sponsorName", title) from public.banner where coalesce("sponsorName", title) ilike '%demo%'
union all
select 'evento destacado', id::text, nombre from public.events where nombre = 'Noche de Networking y Emprendimiento' and is_featured
union all
select 'promo vencida activa', id::text, title from public.promotions where is_active and "endDate" < now()
union all
select 'moderador', user_id::text, '' from public.moderators;

-- 2. Borrar (descomentar después de revisar) ---------------------------
-- begin;
-- delete from public.class_schedule where subject ilike '%(PRUEBA)%';
-- delete from public.confessions where content ilike '%(PRUEBA)%';
-- delete from public.plans where title like '[Prueba]%';          -- participantes y chat se borran por cascada
-- delete from public.trips where concat(origin, ' ', destination) ilike '%(PRUEBA)%';   -- solicitudes, auto y calificaciones, por cascada
-- delete from public.job_postings where title ilike '%(PRUEBA)%';
-- delete from public.products where title ilike '%(PRUEBA)%';    -- sus fotos quedan en Storage
-- update public.banner set "isActive" = false where coalesce("sponsorName", title) ilike '%demo%';
-- update public.events set is_featured = false where nombre = 'Noche de Networking y Emprendimiento';
-- update public.promotions set is_active = false where is_active and "endDate" < now();
-- delete from public.moderators where user_id = '<id del moderador de prueba>';
-- commit;

-- 3. A mano, fuera de SQL ----------------------------------------------
-- · Cambiar la contraseña de prueba de la cuenta de David (Authentication → Users).
-- · Borrar las cuentas de prueba "test" y "dasda" si ya no se usan (Authentication → Users).
-- · Nombrar a los admins y moderadores reales desde el panel (Usuarios → ficha → Roles).
