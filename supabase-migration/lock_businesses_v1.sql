-- =====================================================================
-- CamPlus · Negocios y promociones: solo los administradores los cambian
-- ---------------------------------------------------------------------
-- Antes, cualquier usuario con sesión podía crear, editar o borrar negocios,
-- promociones y las imágenes del bucket "establishments".
-- Siguen vigentes: lectura pública de lo activo, admin_all_establishments,
-- admin_all_promotions y el bucket "admin-media", que es el que usa el panel.
-- Se puede ejecutar más de una vez.
-- =====================================================================
drop policy if exists "Authenticated users can manage establishments" on public.establishments;
drop policy if exists "Authenticated users can manage promotions" on public.promotions;
drop policy if exists "Authenticated users can upload establishment images" on storage.objects;
drop policy if exists "Authenticated users can update establishment images" on storage.objects;
drop policy if exists "Authenticated users can delete establishment images" on storage.objects;
