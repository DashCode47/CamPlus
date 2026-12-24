-- =====================================================================
-- CamPlus · Correos privados y archivos de banners/empleos
-- ---------------------------------------------------------------------
-- 1. Nadie lee `profiles.email` desde la app ni el panel. Cada quien ve el suyo
--    en su sesión y el panel usa admin_list_users(). Las funciones del servidor
--    (service_role) lo siguen leyendo.
--    OJO: los permisos son por columna. Una columna nueva en profiles no se
--    puede leer hasta darle permiso: grant select (columna) on public.profiles to authenticated;
-- 2. Nadie sube, cambia ni borra archivos en "banners" y "careers" desde la app.
--    El panel usa "admin-media". La lectura pública sigue igual.
-- Se puede ejecutar más de una vez.
-- =====================================================================
revoke select on public.profiles from anon, authenticated;
grant select (id, full_name, career, gender, interests, avatar_url, created_at, updated_at,
              is_premium, premium_until, last_active_at, last_reengaged_at)
  on public.profiles to authenticated;

drop policy if exists "Authenticated users can upload banners" on storage.objects;
drop policy if exists "Authenticated users can update banners" on storage.objects;
drop policy if exists "Authenticated users can delete banners" on storage.objects;
drop policy if exists "Authenticated users can upload career documents" on storage.objects;
drop policy if exists "Authenticated users can update career documents" on storage.objects;
drop policy if exists "Authenticated users can delete career documents" on storage.objects;
