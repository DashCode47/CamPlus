# CamPlus — Avances y pendientes

> Actualizado: 9 de diciembre de 2026.
> La estrategia, los precios y el porqué de cada punto están en [MONETIZACION_ROADMAP.md](MONETIZACION_ROADMAP.md). Este documento resume qué está hecho, qué falta y qué quedó a medias.

## Estado en una línea

La base para vender y para retener estudiantes ya está construida y probada en el simulador. El trabajo está commiteado en `main` y subido a GitHub (`DashCode47/CamPlus`), incluido el panel de administración (commit `5eb2448` del 9 de diciembre). La migración del panel todavía no está aplicada en Supabase. **Toda la base de Supabase es de pruebas**.

---

## ✅ Avances

### 1. Infraestructura
- **Supabase migrado a la cuenta nueva** (proyecto `aypaifpbtykozsurpoyq`), con todas las migraciones aplicadas.
- **App iOS compilando en Xcode** y corriendo en el simulador (iPhone 17).
- Esquema de Xcode único: **`camPlus`** (compartido, en `ios/especonnectFront.xcodeproj/xcshareddata/xcschemes/`). Se quitó el esquema roto `especonnectFront`, y `npm run ios` ya usa `--scheme camPlus`. El proyecto y el workspace siguen llamándose `especonnectFront`.
- Arquitectura limpia respetada en todo lo nuevo: `features/*/domain | data | presentation`.

### 2. Monetización (fase 2 del roadmap)
| Qué | Estado |
|---|---|
| Establecimientos destacados (insignia, borde dorado, aparecen primero) | ✅ |
| Productos destacados en el marketplace | ✅ |
| Categoría **Arriendos** y botón "Contactar" por WhatsApp | ✅ |
| Precios en USD; precio $0 se muestra como "Consultar" | ✅ |
| Eventos destacados (`is_featured`) y enlace de entradas (`ticket_url`) | ✅ |
| Bolsa de **Empleos y Prácticas** | ✅ |
| Banners de patrocinadores con enlace y fechas de vigencia | ✅ |
| Métricas para negocios: impresiones, clics y contactos (`engagement_events`) y resumen de 30 días (`engagement_summary_30d`) | ✅ |

Corregido en el camino: el badge "RECOMENDADO" de establecimientos salía al azar, y el badge "DESTACADO" de eventos salía siempre en el primero.

### 3. Retención (plan de retención, puntos 1, 3, 4 y 5)

**"Mi día" y horario**
- Tarjeta "Mi día" en el Home: clase actual ("AHORA") o siguiente ("SIGUIENTE · en 25 min"), resto del día e iniciales del docente.
- Pantalla "Mi horario": días con fecha, color por materia, formulario con detección de choques, editar y eliminar.
- Recordatorio local 15 minutos antes de cada clase.
- El saludo del Home resume el día ("Te queda 1 clase hoy").

**Home rediseñado**
- Orden más simple: saludo → Mi día → accesos rápidos (Horario, Empleos, Beneficios, Eventos, Confesiones) → Destacados.
- Ideas de diseño tomadas de referencias de Dribbble.

**Onboarding tras el primer login**
- Intereses (si el registro no los pidió), eventos y beneficios "para ti", primera clase del horario y permiso de notificaciones.
- Se muestra una sola vez por usuario.

**Confesiones anónimas con moderación**
- Feed, publicar, me gusta, reportar y borrar las propias.
- **Anonimato real:** la base nunca entrega quién escribió qué, ni a los moderadores.
- Filtro automático (v2, 31 de 31 casos de prueba correctos): insultos ecuatorianos con variantes (h1jueput4, p*ta, letras separadas), amenazas, teléfonos, cédulas y correos.
- Límite de 5 confesiones al día. Se oculta sola a los 3 reportes. Lo que reportaste ya no te aparece.
- **Panel de moderación** (escudo en Confesiones, solo para moderadores): pendientes primero, motivos agrupados, Mantener / Eliminar e historial.
- Quien acumula 3 confesiones eliminadas en 30 días no puede publicar durante 7 días.

**Notificaciones con propósito**
- Se planifican en el teléfono cada vez que se abre la app; no necesitan servidor. Solo cubren los próximos 7 días.
- Domingo 19:00 resumen de la semana (si tiene horario), jueves 18:00 planes del fin de semana (solo si hay eventos) y martes 12:30 un beneficio según sus intereses (no repite el mismo negocio en 30 días).
- Máximo 3 por semana, entre las 9:00 y las 21:00. Los recordatorios de clase no cuentan.
- Pantalla **Notificaciones** (campana del Home y Perfil): un interruptor por tipo y la lista de próximos avisos.
- Al tocar un aviso se abre la pantalla que corresponde (Eventos, Beneficios u Horario).
- Código en `src/features/notifications/`; 7 pruebas del planificador en `__tests__/digest-planner.test.ts`.

**Firebase Analytics para cohortes**
- Pantallas vistas, login y registro, onboarding paso a paso, clases agregadas, confesiones (publicadas, bloqueadas y motivo, likes, reportes, moderación), accesos del Home y contenido abierto o contactado.
- Propiedades de usuario para dividir cohortes: carrera, número de intereses y si usa horario.
- Solo se envía en builds de release. No se envían nombres, correos ni textos.

**Header y barra inferior estandarizados**
- Componente único `src/components/ScreenHeader.tsx`: "CAMPLUS" pequeño arriba y el nombre de la pantalla debajo, con un subtítulo opcional y un botón opcional a la derecha.
- Las pestañas no llevan flecha atrás; las pantallas internas sí.
- El header maneja el notch él solo. La pantalla debe usar `View`, no `SafeAreaView`, para no sumar el espacio dos veces. También se quitó el `paddingTop: 20` que agregaban `MarketplaceStack` y `RideStack`.
- Lo usan las 5 pestañas y 17 pantallas internas: Horario, Empleos, Confesiones, Moderación, Notificaciones, Perfil, las de Viajes y Planes, Crear evento y Crear publicación. El Home mantiene su saludo.
- Se quitaron los botones de campana y marcador que no hacían nada en Crear viaje y Crear publicación.
- La barra inferior queda a unos 18 pt del borde (antes a unos 58) y centrada (`NAVBAR_LIFT` en `MainTabNavigator.tsx`).

**Pestaña "Negocios" (Establecimientos + Beneficios en una)**
- La barra inferior pasa de 6 a 5 íconos. La nueva pestaña tiene un selector deslizante **Beneficios | Lugares** con contadores (`src/components/SegmentedControl.tsx`, con `Animated` de React Native, sin dependencias nuevas). Abre en Beneficios.
- Una sola búsqueda arriba: en Beneficios busca por negocio o promoción; en Lugares, por nombre.
- Las dos vistas quedan montadas: cambiar de una a otra no pierde el scroll ni vuelve a cargar.
- El acceso "Beneficios" del Home, el "Ver todos" de "Beneficios para ti" y el aviso semanal de beneficio abren Negocios en la vista Beneficios.
- Se quitaron los filtros de Lugares (Cafeterías, Bibliotecas…): no filtraban nada porque los negocios no tienen categoría en la base.
- La pestaña sigue registrada como `posts` en `MainTabNavigator` y su primera pantalla como `BenefitsList`, para no romper enlaces existentes.
- Referencias de diseño revisadas (bencho, uiarc, kobra, affectUI, evilcharts, transitions.dev, beUI, boardUI): todas son para web salvo beUI Native, que pide Reanimated y Uniwind. Se usaron solo como inspiración (el Segmented Control de affectUI y el "Tabs sliding" de transitions.dev).

**Planes rediseñados (pestaña Eventos → Planes)**
- Selector Eventos | Planes con el mismo `SegmentedControl` de Negocios. "Ver planes para hoy" del Home abre directo en Planes (parámetro `tab` de `EventsList`).
- Arriba hay una caja para crear ("¿Qué plan armas hoy?") con atajos Deporte, Café, Estudio y Fiesta. Abre `QuickCreatePlanSheet`: chips de tipo, día (14 días), hora (cada 30 min, solo futuras si es hoy), lugar (lista fija: Biblioteca, Canchas, Comedor, Coliseo, Cafetería, o texto libre), contador de cupos, aprobación y detalles opcionales. La pantalla larga `CreatePlanScreen` queda pero ya no se enlaza desde la pestaña.
- "Tus próximos": tarjetas de los planes que creaste o a los que te uniste. Reemplaza al botón "Mis Planes", que se veía cortado; "Ver todos" lleva a `MyPlansScreen`.
- La lista se agrupa por día (Hoy, Mañana, "Viernes 12 dic") con filas (`PlanRow`) que traen hora, lugar, avatares, cupos libres y el botón en la misma fila: Unirme, Pedir, Enviada, Lleno, Dentro o Tuyo. Los filtros por tipo solo muestran tipos que tienen planes.
- La hoja de detalle quedó más corta: fecha, hora y lugar en chips, barra "Van X de Y", botones "Estás dentro" / "Organizas tú", "Salir del plan" como enlace aparte y botón Compartir.
- Arreglos: ya no se muestran planes pasados (el store pide desde hoy y el refresco en tiempo real conserva los filtros); la fecha salía un día antes por leer `YYYY-MM-DD` como UTC, y crear o editar un plan después de las 19:00 lo guardaba para el día siguiente por `toISOString()`. Todo usa ahora `src/features/events/presentation/utils/plan-format.ts`.
- Se borró `PlanCard.tsx`, que ya no se usaba.
- Arreglos encontrados al probar: si te unías desde la fila y abrías el detalle enseguida, el detalle mostraba "Unirme" con datos viejos y al tocarlo te sacaba del plan. Ahora el detalle toma la versión fresca del plan y decide unirse o salir según lo que muestra. Las solicitudes pendientes ya no salen como asistentes (avatares ni "Van X de Y"), y dice "1 cupo libre" en singular.
- El organizador ahora ve las solicitudes: en su fila el botón "Tuyo" cambia a "N solicitudes" (ámbar), y en el detalle el botón dice "Revisar N solicitudes" o "Organizas tú · Gestionar" y lleva a `ManagePlanParticipants`. Antes solo se llegaba por "Ver todos" → Mis planes. También se corrigió "Participanstes" en Mis planes y el botón de confirmar al rechazar una solicitud dice "Rechazar" en vez de "Remover".

### 4. Panel web de administración (`admin/`) — *escrito, sin aplicar en Supabase*
- Sitio web aparte (Vite + React + Tailwind) con las mismas cuentas de Supabase. Instrucciones en [admin/README.md](../admin/README.md).
- **Secciones:** Inicio (pendientes y altas por día), Usuarios, Confesiones, Eventos, Planes (con su chat), Marketplace, Negocios y promociones, Banners, Empleos, Métricas por anuncio ("Copiar reporte" para el cliente) y Registro de acciones.
- **Bloquear usuarios** con motivo y duración (1, 7, 30 días o indefinido): no puede iniciar sesión, la base le impide crear o editar contenido aunque tenga la sesión abierta, y la app le cierra la sesión mostrando el motivo. Desde su ficha se puede ocultar todo su contenido de una vez.
- **Roles desde el panel:** admin (todo) y moderador (solo Confesiones). Los admins también moderan confesiones, que siguen siendo anónimas para todos.
- Cada acción queda en `admin_audit_log`.
- Migración `supabase-migration/admin_panel_v1.sql`: tablas `admins`, `user_bans` y `admin_audit_log`, funciones `admin_*`, políticas RLS para admins (se suman a las de los estudiantes, no las cambian), bucket `admin-media` para imágenes y el arreglo de `user_push_tokens`.
- **Arreglo de seguridad incluido:** `user_push_tokens` se podía leer sin iniciar sesión (cualquiera con la anon key veía los tokens de push). La migración deja que cada usuario vea solo los suyos.
- La app (`auth.repository.impl.ts`) revisa `user_bans` al entrar y al restaurar la sesión.
- `admin/` queda fuera de TypeScript, Metro y Jest de la app.
- **Falta:** aplicar la migración, nombrar el primer admin, probar cada sección con datos reales y publicarlo (Vercel o Netlify). Solo se vio la pantalla de login.

### Archivos clave
| Pieza | Dónde |
|---|---|
| Monetización (SQL) | `supabase-migration/monetization_v1.sql` |
| Horario (SQL) | `supabase-migration/retention_v1_schedule.sql` |
| Confesiones, filtro y moderación (SQL) | `supabase-migration/retention_v2_confessions*.sql` |
| Métricas para negocios | `src/services/analytics.service.ts` |
| Analítica de producto | `src/services/product-analytics.ts` |
| Horario y "Mi día" | `src/features/schedule/` |
| Onboarding | `src/features/onboarding/presentation/screens/SetupScreen.tsx` |
| Confesiones y moderación | `src/features/confessions/` |
| Empleos | `src/features/jobs/` |
| Panel de administración | `admin/` y `supabase-migration/admin_panel_v1.sql` |

---

## ⏳ Pendientes

### Siguiente en el plan de retención
1. **Lanzamiento por embajadores** (punto 6): 1–2 por carrera y un pico en cada inicio de semestre. Es trabajo fuera de la app.
2. **Notificaciones desde servidor:** las actuales solo se planifican cuando el estudiante abre la app. Para traer de vuelta a quien dejó de abrirla (por ejemplo "Hace una semana que no entras: hay 4 eventos nuevos") hace falta push desde Supabase, y eso requiere configurar APNs y probar en un iPhone real.

### Producto
- **Calendario académico oficial** (feriados, exámenes): hace falta conseguir los datos de la ESPE.
- Información útil: transporte y menú del comedor.
- ~~En el onboarding, "beneficios para ti" solo miraba los 10 negocios más nuevos~~: corregido junto con la pestaña Beneficios (sin probar en el simulador, porque el onboarding se muestra una sola vez por usuario).
- **Moderación:**
  - ~~No hay pantalla para nombrar moderadores~~: se hace desde el panel (Usuarios → ficha → Roles), cuando se aplique la migración.
  - Los moderadores no reciben aviso cuando llega un reporte.
- **Negocios:**
  - Reporte para clientes: el panel copia un resumen por anuncio (Métricas). Falta un PDF mensual con diseño.
  - ~~Marcar algo como destacado se hace por SQL~~: se hace desde el panel (negocios, productos y eventos).
  - Kit de ventas (PDF con métricas y precios) y cobro manual por transferencia o DeUna.
- **Fase 3:** venta de entradas en la app, "destacar mi anuncio" autogestionado, premium estudiantil, otras universidades.

- ~~Tarjetas de Lugares con datos inventados~~ (corregido): ya no muestran 4,8 estrellas, "CAFETERÍA", "Abierto ahora" ni "A 5 min", ni el botón de marcador que no hacía nada. Ahora muestran descripción, dirección y una etiqueta "Beneficio" si el negocio tiene una promoción vigente. Si más adelante se quiere categoría, horario o calificación, primero hay que agregar esos campos a la base.

### Técnicos
- [x] **Header estándar en todas las pantallas internas.** Quedan con su propio diseño solo los detalles con imagen grande (evento, viaje, publicación, beneficio, comentarios del plan) y login y registro. *Sin abrir en el simulador:* Mis viajes, Editar viaje, Solicitudes, Calificar conductor, Mis planes, Crear y editar plan y Participantes.
- [x] **Beneficios vacío (corregido, probado en el simulador):** la pantalla pedía solo los 10 negocios más nuevos y los que tienen promociones son más antiguos. Ahora la consulta filtra en Supabase los negocios con una promoción vigente (activa, ya empezada y sin vencer; regla `isPromotionAvailable` en `establishment.entity.ts`). También se arregló que el acceso "Beneficios" del Home y el aviso semanal de beneficio abrían Establecimientos en vez de Beneficios (la pestaña se llama `posts` en el navegador).
- [x] **Git:** el repositorio existe y el trabajo de monetización y retención está en `main` y en GitHub.
- [x] **Limpiar estado al cerrar sesión:** `src/core/session/reset-user-state.ts` borra horario y recordatorios, confesiones, acceso de moderador e identidad de analítica. Se llama al cerrar sesión, cuando la sesión expira y cuando entra otro usuario. *Falta probarlo en el simulador con dos cuentas.* Si se agrega un store con datos del usuario, hay que sumarlo ahí.
- [ ] **RLS de `user_push_tokens`:** se podía leer sin sesión. El arreglo está en `admin_panel_v1.sql`; falta aplicarlo y confirmar que la app sigue guardando el token.
- [ ] `profiles`: cada usuario puede editar su propia fila completa, incluido `is_premium`. Antes de cobrar premium hay que impedir que lo cambie él mismo (política o trigger).
- [ ] **Activar Google Analytics en el proyecto de Firebase** (Configuración → Integraciones) y confirmar que llegan datos desde una build de release.
- [ ] Error de TypeScript que ya existía en `CreateEventScreen` y errores de lint antiguos (variables sin usar en `auth.store.ts` y `RootNavigator.tsx`).
- [ ] El aviso "Error getting FCM token" en el simulador es normal (el simulador no recibe push). Hay que probar las notificaciones push en un iPhone real.

### Sin verificar
- El recordatorio de clase y los avisos semanales quedan programados, pero no se vieron llegar ni se probó abrir la app tocándolos.
- Ningún evento de analítica se ha visto todavía en la consola de Firebase.
- Nada se ha probado en Android.
- Planes: probado en el simulador con planes de prueba (crear, feed por día, filtros, Unirme, Pedir → Enviada, Lleno, detalle, Salir y volver a entrar, aprobar y rechazar solicitudes, enviar comentarios). Falta probar Compartir.
- [x] **Tiempo real de planes activado (9 dic 2026):** la publicación `supabase_realtime` estaba vacía, así que ni el chat ni el feed de planes se actualizaban solos. Se agregaron `plan_chat_messages`, `plans` y `plan_participants` con la migración `enable_realtime_plans`. Probado: un mensaje de otra cuenta apareció en el chat abierto a los ~2 segundos. Las demás tablas siguen fuera; si otra pantalla usa tiempo real hay que agregarla también.
- [x] **Feed de planes más liviano con muchos usuarios:** cada unión, salida o aprobación en cualquier plan hacía que todos los que tenían Planes abierto recargaran la lista completa. Ahora la recarga espera 2 segundos y junta los cambios seguidos en una sola (`PLANS_RELOAD_DELAY_MS` en `plan.store.ts`). Además, `PlansTab` solo escucha cambios mientras está en pantalla y recarga una vez al volver. Probado: dos uniones seguidas se vieron juntas a los ~2 s. Más adelante, con mucho más uso, convendría actualizar solo el plan que cambió en vez de toda la lista.
- [x] **Fechas de eventos (9 dic 2026):** la pestaña Eventos descargaba todos los eventos, pasados incluidos y empezando por los más viejos, con tope de 50, así que con el tiempo los próximos iban a dejar de aparecer. Ahora `fetchEvents` pide a la base solo los vigentes (los que no han terminado; si no tienen hora de fin, los de hoy en adelante). El calendario semanal mostraba cada evento un día antes ("MIÉ 3" para el jueves 4) por usar UTC; ahora usa el día local. "Próximamente" mantiene un evento hasta que termina, no hasta que empieza. Probado en el simulador: el calendario dice JUE 4 y JUE 18 y cada día muestra su evento.
- [x] **Solo eventos aprobados (9 dic 2026):** la lista de eventos (pestaña Eventos y el evento próximo del Home) pide solo los que tienen `is_acepted = true`, más los del propio usuario para que no desaparezcan mientras esperan revisión. Al crear un evento, el aviso ahora dice "¡Evento enviado!" y explica que lo verán todos cuando lo aprueben. Probado con el mismo filtro por la API: la cuenta "test" ve solo la Noche de Networking; David ve también su Conferencia de IA pendiente.
- [x] **Etiqueta "En revisión" (9 dic 2026):** los eventos propios pendientes muestran "EN REVISIÓN" en el carrusel (en lugar de "DESTACADO"), "En revisión · solo tú lo ves" en la lista del día y un aviso en el detalle. Probado en el simulador con la Conferencia de IA.
- [x] **Tira de fechas más clara (9 dic 2026):** la sección se llamaba "Calendario Semanal" pero muestra solo los días con eventos, que pueden estar a semanas de distancia ("JUE 4" y "JUE 18" sin mes confundían). Ahora se llama "Fechas con eventos" y cada día muestra el mes, y el año si no es el actual ("FEB 2027").
- [x] **Categoría Videojuegos en planes (9 dic 2026):** nuevo valor `VIDEOJUEGOS` en el enum `PlanCategory` de la base (migración `add_plan_category_videojuegos`) y en la app (🎮, verde claro), en todas las listas: formulario rápido, selector de categoría, detalle, Mis planes y filtros. Visto en el formulario del simulador; no se publicó un plan de prueba. Los atajos rápidos de arriba siguen siendo Deporte, Café, Estudio y Fiesta.
- [x] **Marketplace: guardados reales (9 dic 2026):** el marcador del detalle de un producto solo cambiaba en pantalla y se perdía al salir. Ahora se guarda en la tabla nueva `product_favorites` (migración `create_product_favorites`; cada usuario solo ve y cambia los suyos). En el Marketplace hay un filtro "Guardados" junto a "Todo" con los productos guardados (la búsqueda también filtra ahí); los productos dados de baja no aparecen. Probado en el simulador: guardar, verlo en Guardados, quitarlo y la lista vacía con su mensaje; la base quedó sin filas de prueba.
- [x] **Marketplace: vendedor real (9 dic 2026):** "Información del vendedor" decía siempre "Vendedor / Estudiante". Ahora muestra la foto (o la inicial), el nombre y la carrera del perfil del autor, y "(tú)" si es tuyo. De paso, un producto recién creado ya trae bien el nombre y la foto del autor.
- [x] **Marketplace: compartir y saltos de línea (9 dic 2026):** el botón de compartir del detalle abre el menú del sistema con el título, el precio, la primera línea de la descripción y "Míralo en el Marketplace de CamPlus" (la app no tiene enlaces que abran un producto, así que se comparte como texto, igual que los planes). Las descripciones guardadas con "\\n" como texto ahora se ven con saltos de línea reales (se corrige al leer; no se tocaron los datos de la base). Probado en el simulador.
- [x] **Marketplace: formato de WhatsApp (9 dic 2026):** las descripciones muestran `*negrita*`, `_cursiva_` y `~tachado~` como en WhatsApp, sin los símbolos (`src/core/utils/chat-format.ts` + componente `src/components/FormattedText.tsx`, reutilizable en otras pantallas). Las marcas sin pareja o dentro de una palabra ("2*3", "snake_case") se dejan tal cual. Al compartir se quitan las marcas. Probado con descripciones reales en el simulador.
- [x] **Crear evento: subir imagen (9 dic 2026):** al tocar la imagen no pasaba nada porque faltaba importar `Alert`: el menú Galería/Cámara fallaba en silencio. Ya abre la galería y la imagen aparece en el banner. Además se muestran mensajes claros si se cancela, no hay cámara o no hay permiso, y se agregaron los textos de permiso de cámara y fotos en `Info.plist` (iOS los exige para la cámara y para pedir acceso a fotos). TypeScript queda sin errores.
- [ ] Marketplace, pendiente: las tarjetas del listado no tienen botón de guardar (solo el detalle).
- [ ] Pendiente de la aprobación de eventos: el filtro está en la app, no en las reglas de la base (cualquiera con la API puede leer eventos no aprobados; no es grave porque son públicos, pero conviene saberlo). Se aprueban desde el panel (Eventos → Por aprobar). Rechazar = borrar; el estudiante no recibe aviso.
- [ ] Detalles del chat de planes: el aviso dice "Alguien creó este plan" sin el nombre; rechazar una solicitud aparece como "Un participante fue removido del plan"; la cabecera del chat cuenta los avisos del sistema como comentarios ("4 comentarios") mientras el detalle dice "Ver todos (2)".

---

## 🧪 Datos de prueba que hay que limpiar antes de lanzar
- Clases de horario y confesiones marcadas "(PRUEBA)".
- El evento "Noche de Networking y Emprendimiento" quedó marcado como destacado.
- Banner "Demo Patrocinador" en el Home.
- La promoción "Mes del amor" de Bliss day spa venció el 8 de agosto de 2026 pero sigue con `is_active = true`. La app ya no la muestra; conviene apagarla o renovarla.
- Usuario moderador de prueba en la tabla `moderators`.
- La cuenta de prueba de David tiene una contraseña de prueba.
- 4 planes con título "[Prueba]" (9 al 11 de dic de 2026): fútbol (creado por David), cálculo con aprobación (David con solicitud pendiente), café (David dentro) y noche de juegos llena. Los organizan las cuentas de prueba "test" y "dasda". Se borran con `delete from plans where title like '[Prueba]%';` (los participantes se borran solos por cascada). Como son de estos días, quedan ocultos solos después del 11 de dic. Además está "[Prueba] Repaso" (hoy 11:30, con aprobación, de David): "test" aprobado, "dasda" rechazado y 4 mensajes de chat; se borra con la misma consulta.
