# CamPlus · Panel de administración

Panel web para gestionar CamPlus sin escribir SQL. Usa el mismo proyecto de Supabase que la app y las mismas cuentas.

## Qué se puede hacer

| Sección | Para qué |
|---|---|
| Inicio | Resumen del día, lo que está pendiente y nuevos usuarios por día |
| Usuarios | Buscar, ver lo que publicó cada uno, bloquear/desbloquear, dar rol de admin o moderador, premium |
| Confesiones | Cola de reportes: Mantener / Eliminar (también la ven los moderadores) |
| Eventos | Aprobar los que crean los estudiantes, destacar, editar, crear eventos oficiales, borrar |
| Planes | Ver próximos y pasados, cancelar, leer el chat y borrar mensajes |
| Marketplace | Destacar con fecha de fin, retirar, volver a publicar, borrar |
| Negocios | Crear y editar negocios, destacado pagado (fecha y plan), promociones |
| Banners | Banners del Home con patrocinador, enlace, fechas y prioridad |
| Empleos | Ofertas de empleo y prácticas; renovar las vencidas |
| Métricas | Impresiones, clics y contactos por anuncio; "Copiar reporte" para enviar al cliente |
| Registro de acciones | Quién hizo qué y cuándo desde el panel |

## Primera vez

1. **Aplicar la migración** `supabase-migration/admin_panel_v1.sql` en el SQL Editor de Supabase.
2. **Nombrar el primer admin** (luego se nombran desde el panel, en Usuarios):
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'tu-correo@ejemplo.com';
   ```
3. **Configurar y arrancar**:
   ```bash
   cd admin
   cp .env.example .env   # URL y anon key del proyecto (las mismas de la app)
   npm install
   npm run dev            # http://localhost:5180
   ```

## Roles

- **Admin**: todo el panel.
- **Moderador**: solo Confesiones (en el panel y en la app).
- Cualquier otra cuenta ve "no tiene acceso".

Los permisos los decide la base de datos (`is_admin()` en las políticas RLS y en las funciones `admin_*`), no el panel: aunque alguien abra el panel con otra cuenta, Supabase no le deja leer ni cambiar nada.

## Bloquear usuarios

Un usuario bloqueado:
- no puede iniciar sesión (`auth.users.banned_until`);
- no puede crear ni editar eventos, planes, mensajes, productos, viajes ni confesiones aunque tenga la sesión abierta (trigger `block_banned_writes`);
- y al abrir la app se le cierra la sesión con el motivo.

Su contenido no se borra solo. Desde su ficha está "Ocultar todo su contenido" (retira sus productos y cancela sus planes próximos).

## Publicar

Es un sitio estático (`npm run build` genera `dist/`). Se puede subir a Vercel o Netlify con las dos variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`. La anon key es pública por diseño; la seguridad está en RLS. Nunca pongas la `service_role` key en el panel.
