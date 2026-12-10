# CamPlus — Avances y pendientes

> Actualizado: 10 de diciembre de 2026.
> La estrategia, los precios y el porqué de cada punto están en [MONETIZACION_ROADMAP.md](MONETIZACION_ROADMAP.md). Este documento resume qué está hecho, qué falta y qué quedó a medias.

## Estado en una línea

La base para vender y para retener estudiantes ya está construida y probada en el simulador. El 10 de diciembre se sumó lo necesario para lanzar: enlaces compartibles, Mixpanel en lugar de Firebase Analytics, la bandera de correo institucional, el cierre del agujero de `send-push` y las reglas de premium y eventos en la base. **Hay un solo ambiente de Supabase: hoy es de pruebas y será el de producción** (antes de abrirlo a estudiantes se corre `cleanup_test_data.sql`). Las migraciones `admin_panel_v1.sql` y `launch_hardening_v1.sql` todavía no están aplicadas (ver *Para activar*).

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

**Analítica de producto con Mixpanel** *(antes Firebase Analytics; cambiado el 10 dic 2026)*
- `src/services/product-analytics.ts`, misma interfaz que antes: las pantallas no cambiaron.
- `app_open` al abrir y al volver a la app (base del reporte de Retención de Mixpanel), `screen_view` por pantalla, login y registro, onboarding paso a paso, clases agregadas, confesiones (publicadas, bloqueadas y motivo, likes, reportes, moderación), accesos del Home, contenido abierto o contactado, enlaces compartidos y abiertos, y registros bloqueados por dominio.
- Carrera, número de intereses y si usa horario van como *super properties* (en cada evento) y en el perfil de Mixpanel.
- Al cerrar sesión se llama `reset()`: el siguiente estudiante empieza con otro id.
- Token en `.env` (`MIXPANEL_TOKEN`). Solo se envía en builds de release; para verlo en desarrollo, `ANALYTICS_IN_DEV = true` (mejor con un proyecto de Mixpanel de pruebas). No se envían nombres, correos ni textos.
- Se quitó `@react-native-firebase/analytics`. Firebase sigue para push (Messaging) y Remote Config.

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

### 5. Preparación para el lanzamiento (10 dic 2026) — *escrito y compilado, falta activar*

**Enlaces compartibles (deep links)**
- Compartir un plan, un evento o un producto manda el texto y un enlace: `https://camplus-links.vercel.app/plan/<id>`, `/evento/<id>` o `/producto/<id>`.
- Con la app instalada, el enlace la abre en ese plan (hoja de detalle en Planes), evento o producto. Si el estudiante no inició sesión, el enlace espera y se abre después de entrar.
- Sin la app, abre una página con la vista previa (título, fecha o precio, foto) y los botones de las tiendas; WhatsApp muestra esa vista previa. Sitio en `links/` (Vercel), datos de la función `share_preview`.
- También funciona el esquema `camplus://plan/<id>`.
- Las notificaciones push pueden traer un enlace: al tocarlas se abre el plan. Las de planes ya lo traen.
- Código: `src/core/utils/deep-link.ts` (armar y leer enlaces, con pruebas), `src/services/deep-links.ts`, `SceneDelegate` en `AppDelegate.swift`, `Info.plist`, `especonnectFront.entitlements` y `AndroidManifest.xml`.
- El detalle de producto ahora puede abrir solo con el id, y el de evento dice "ya no está disponible" con botón Volver. El botón Compartir de eventos no hacía nada; ahora comparte.

**Correo permitido (Firebase Remote Config)**
- Usa el parámetro que ya existe en la consola: `allowed_email_domains` (hoy `@espe.edu.ec,@hotmail.com,@outlook.com,@gmail.com`).
- El registro solo acepta esos dominios (y sus subdominios, como `est.espe.edu.ec`). Para dejarlo exclusivo para estudiantes, basta con dejar solo `@espe.edu.ec`. Las cuentas que ya existen pueden seguir entrando.
- Si el parámetro está vacío o no se puede leer (sin internet), se acepta cualquier correo: un fallo nunca bloquea registros.
- Los otros parámetros de la consola (`app_status`, `maintenance_message`, `min_required_version`, `update_url_android`) todavía no los lee la app. Ojo: `update_url_android` apunta a `com.camplus.app`, pero el paquete de la app es `com.camplus`.
- Es un control de la app, no de la base: alguien que llame a la API de Supabase directamente podría registrarse con otro correo. Para cerrarlo del todo haría falta un "auth hook" en Supabase con la misma regla.
- Código: `src/services/remote-config.ts`, `src/core/utils/email-domain.ts` (con pruebas) y `RegisterScreen.tsx`.

**Seguridad**
- **`send-push` estaba abierta:** cualquiera con la URL podía mandar cualquier notificación a cualquier estudiante. Ahora la app solo dice qué pasó ("pedí unirme al plan X") y la función lo verifica en la base y escribe el texto. Exige sesión, rechaza a los bloqueados y limita a 30 avisos por hora por estudiante (`push_log`). Los trabajos del servidor la llaman con la service role key.
- **Premium:** un trigger impide que un estudiante cambie `is_premium` o `premium_until` en su perfil. Solo admins o el servidor.
- **Eventos no aprobados:** la regla está en la base (RLS): solo los ven su creador y los admins. Un estudiante tampoco puede aprobar ni destacar su propio evento.
- Todo en `supabase-migration/launch_hardening_v1.sql`.

**Notificaciones desde el servidor**
- **Moderadores:** cuando alguien reporta una confesión, moderadores y admins reciben un push ("Hay N confesiones reportadas esperando revisión"), como mucho uno cada 15 minutos y sin revelar al autor.
- **Recuperar inactivos:** función `reengage`. Los jueves a las 18:00 avisa a quien no abre la app hace 7 a 30 días: "Hay 3 eventos y 5 planes cerca del campus". Si no hay nada esa semana, no manda nada. Como mucho uno por semana por estudiante. La app marca `last_active_at` al abrirse (`src/services/activity.ts`).

**Arreglos**
- Chat de planes: los avisos dicen el nombre ("Ana creó este plan"; antes decía "Alguien" porque se leía `name` y el registro guarda `full_name`). Rechazar una solicitud ya no escribe "un participante fue removido" en el chat. El contador del chat cuenta solo comentarios, y "Ver todos (N)" muestra el total real (antes tenía tope de 3).
- Marketplace: botón de guardar en cada tarjeta del listado.
- Crear publicación: cada foto elegida tiene una "x" para quitarla (antes no se podía).
- Calificar conductor: el comentario no se podía escribir (era un texto con un `TODO`). Ahora es un campo de texto.
- Lint: se quitaron las 50 variables e imports sin usar. Se borró `RidePostScreen`, que no se abría desde ningún lado.

### Para activar (en este orden)
1. ~~Supabase → SQL Editor: correr `admin_panel_v1.sql` y después `launch_hardening_v1.sql`~~ (aplicadas el 10 dic; verificado por la API). El parche `launch_hardening_v1_1.sql` (precio en la vista previa) también está aplicado.
2. ~~Desplegar las funciones~~ (10 dic): `send-push` y `reengage` desplegadas y secreto `CRON_SECRET` creado. Probado: rechazan llamadas sin sesión, con la anon key o con un secreto falso. **Al volver a desplegar, usar siempre `--no-verify-jwt`**: `npx supabase functions deploy send-push --project-ref aypaifpbtykozsurpoyq --use-api --no-verify-jwt`. Sin esa opción el gateway exige JWT y el cron deja de funcionar; las funciones verifican al que llama por su cuenta.
3. ~~Guardar `CRON_SECRET` en Vault y correr `reengage_cron.sql`~~ (10 dic, confirmado en `cron.job`): jueves 23:00 UTC (18:00 Ecuador). El cron usa ese secreto y no la service role key: si se filtra, solo sirve para disparar la notificación semanal.
4. ~~Publicar `links/` en Vercel~~ (10 dic): https://camplus-links.vercel.app (proyecto `camplus-links`, cuenta dashcode47). Team ID de Apple (`BM7CJ5U752`) puesto en `apple-app-site-association` y en el proyecto de Xcode. Para volver a publicar: `cd links && vercel deploy --prod`.
5. ~~Firebase → Remote Config~~: ya existe `allowed_email_domains`.
6. Xcode: en Signing & Capabilities deben aparecer *Push Notifications* y *Associated Domains* (vienen del archivo de entitlements); el equipo de Apple tiene que tenerlas habilitadas.

### Archivos clave
| Pieza | Dónde |
|---|---|
| Monetización (SQL) | `supabase-migration/monetization_v1.sql` |
| Horario (SQL) | `supabase-migration/retention_v1_schedule.sql` |
| Confesiones, filtro y moderación (SQL) | `supabase-migration/retention_v2_confessions*.sql` |
| Métricas para negocios | `src/services/analytics.service.ts` |
| Analítica de producto (Mixpanel) | `src/services/product-analytics.ts` |
| Enlaces compartibles | `src/services/deep-links.ts`, `src/core/utils/deep-link.ts`, `links/` |
| Remote Config (correo institucional) | `src/services/remote-config.ts` |
| Endurecimiento y vista previa (SQL) | `supabase-migration/launch_hardening_v1.sql` |
| Push verificadas y recuperar inactivos | `supabase/functions/send-push`, `supabase/functions/reengage` |
| Horario y "Mi día" | `src/features/schedule/` |
| Onboarding | `src/features/onboarding/presentation/screens/SetupScreen.tsx` |
| Confesiones y moderación | `src/features/confessions/` |
| Empleos | `src/features/jobs/` |
| Panel de administración | `admin/` y `supabase-migration/admin_panel_v1.sql` |

---

## ⏳ Pendientes

### Siguiente en el plan de retención
1. **Lanzamiento por embajadores** (punto 6): 1–2 por carrera y un pico en cada inicio de semestre. Es trabajo fuera de la app.
2. ~~Notificaciones desde servidor~~: escritas (función `reengage`, ver sección 5). Falta activarlas y probarlas en un iPhone real con APNs configurado en Firebase.
3. **Cupón canjeable en el local** (QR o código por estudiante), para mostrarle a cada negocio canjes y no solo clics. Sin empezar.

### Producto
- **Calendario académico oficial** (feriados, exámenes): hace falta conseguir los datos de la ESPE.
- Información útil: transporte y menú del comedor.
- ~~En el onboarding, "beneficios para ti" solo miraba los 10 negocios más nuevos~~: corregido junto con la pestaña Beneficios (sin probar en el simulador, porque el onboarding se muestra una sola vez por usuario).
- **Moderación:**
  - ~~No hay pantalla para nombrar moderadores~~: se hace desde el panel (Usuarios → ficha → Roles), cuando se aplique la migración.
  - ~~Los moderadores no reciben aviso cuando llega un reporte~~: reciben un push (sección 5), cuando se despliegue `send-push`.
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
- [x] `profiles.is_premium` protegido con trigger (`launch_hardening_v1.sql`, falta aplicar).
- [x] ~~Activar Google Analytics en Firebase~~: se reemplazó por Mixpanel. Falta confirmar que llegan datos desde una build de release.
- [x] TypeScript sin errores y sin variables sin usar en el lint. Quedan 21 avisos `react-hooks/exhaustive-deps` antiguos: son efectos que cargan datos una vez y agregar las dependencias a ciegas puede provocar recargas en bucle; conviene revisarlos uno por uno.
- [ ] `__tests__/App.test.tsx` (la prueba de ejemplo de React Native) falla desde antes: Jest no transforma `@react-navigation` ni tiene mocks de los módulos nativos. Las demás pruebas pasan (`digest-planner`, `deep-link`, `email-domain`).
- [ ] Android firma el build de release con `debug.keystore`. Para Play Store hace falta una clave de release y su huella en `links/public/.well-known/assetlinks.json`.
- [ ] El aviso "Error getting FCM token" en el simulador es normal (el simulador no recibe push). Hay que probar las notificaciones push en un iPhone real.

### Sin verificar
- El recordatorio de clase y los avisos semanales quedan programados, pero no se vieron llegar ni se probó abrir la app tocándolos.
- Ningún evento de analítica se ha visto todavía en Mixpanel (solo se envían desde builds de release).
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
- [x] Marketplace: botón de guardar en las tarjetas del listado.
- [x] Aprobación de eventos en las reglas de la base (`launch_hardening_v1.sql`, falta aplicar). Rechazar sigue siendo borrar y el estudiante no recibe aviso.
- [x] Detalles del chat de planes (nombres, rechazo y contador): corregidos.

---

## 🧪 Datos de prueba que hay que limpiar antes de lanzar

Script listo en `supabase-migration/cleanup_test_data.sql`: primero muestra lo que va a borrar y el borrado está comentado.

- Clases de horario y confesiones marcadas "(PRUEBA)".
- El evento "Noche de Networking y Emprendimiento" quedó marcado como destacado.
- Banner "Demo Patrocinador" en el Home.
- La promoción "Mes del amor" de Bliss day spa venció el 8 de agosto de 2026 pero sigue con `is_active = true`. La app ya no la muestra; conviene apagarla o renovarla.
- Usuario moderador de prueba en la tabla `moderators`.
- La cuenta de prueba de David tiene una contraseña de prueba.
- 4 planes con título "[Prueba]" (9 al 11 de dic de 2026): fútbol (creado por David), cálculo con aprobación (David con solicitud pendiente), café (David dentro) y noche de juegos llena. Los organizan las cuentas de prueba "test" y "dasda". Se borran con `delete from plans where title like '[Prueba]%';` (los participantes se borran solos por cascada). Como son de estos días, quedan ocultos solos después del 11 de dic. Además está "[Prueba] Repaso" (hoy 11:30, con aprobación, de David): "test" aprobado, "dasda" rechazado y 4 mensajes de chat; se borra con la misma consulta.
