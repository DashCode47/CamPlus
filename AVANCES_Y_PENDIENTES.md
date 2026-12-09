# CamPlus — Avances y pendientes

> Actualizado: 9 de diciembre de 2026.
> La estrategia, los precios y el porqué de cada punto están en [MONETIZACION_ROADMAP.md](MONETIZACION_ROADMAP.md). Este documento resume qué está hecho, qué falta y qué quedó a medias.

## Estado en una línea

La base para vender y para retener estudiantes ya está construida y probada en el simulador. **Nada está commiteado** (la carpeta todavía no es un repositorio git), y **toda la base de Supabase es de pruebas**.

---

## ✅ Avances

### 1. Infraestructura
- **Supabase migrado a la cuenta nueva** (proyecto `aypaifpbtykozsurpoyq`), con todas las migraciones aplicadas.
- **App iOS compilando en Xcode** y corriendo en el simulador (iPhone 17).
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

---

## ⏳ Pendientes

### Siguiente en el plan de retención
1. **Lanzamiento por embajadores** (punto 6): 1–2 por carrera y un pico en cada inicio de semestre. Es trabajo fuera de la app.
2. **Notificaciones desde servidor:** las actuales solo se planifican cuando el estudiante abre la app. Para traer de vuelta a quien dejó de abrirla (por ejemplo "Hace una semana que no entras: hay 4 eventos nuevos") hace falta push desde Supabase, y eso requiere configurar APNs y probar en un iPhone real.

### Producto
- **Calendario académico oficial** (feriados, exámenes): hace falta conseguir los datos de la ESPE.
- Información útil: transporte y menú del comedor.
- En el onboarding, "beneficios para ti" solo mira los 10 negocios más nuevos; los que tienen promociones son más antiguos y quedan fuera (en los avisos ya está resuelto).
- **Moderación:**
  - No hay pantalla para nombrar moderadores; por ahora es un `insert` en SQL (ver `retention_v2_confessions_moderation.sql`).
  - Los moderadores no reciben aviso cuando llega un reporte.
- **Negocios:**
  - Panel o reporte mensual para clientes (hoy se consulta `engagement_summary_30d` a mano).
  - Marcar algo como destacado se hace por SQL; no hay panel de administración.
  - Kit de ventas (PDF con métricas y precios) y cobro manual por transferencia o DeUna.
- **Fase 3:** venta de entradas en la app, "destacar mi anuncio" autogestionado, premium estudiantil, otras universidades.

### Técnicos
- [x] **Header estándar en todas las pantallas internas.** Quedan con su propio diseño solo los detalles con imagen grande (evento, viaje, publicación, beneficio, comentarios del plan) y login y registro. *Sin abrir en el simulador:* Mis viajes, Editar viaje, Solicitudes, Calificar conductor, Mis planes, Crear y editar plan y Participantes.
- [ ] La pestaña Beneficios muestra "No hay beneficios disponibles" aunque hay 3 promociones activas en la base (sin investigar).
- [ ] **Inicializar git y hacer el primer commit.** Todo el trabajo está solo en disco.
- [x] **Limpiar estado al cerrar sesión:** `src/core/session/reset-user-state.ts` borra horario y recordatorios, confesiones, acceso de moderador e identidad de analítica. Se llama al cerrar sesión, cuando la sesión expira y cuando entra otro usuario. *Falta probarlo en el simulador con dos cuentas.* Si se agrega un store con datos del usuario, hay que sumarlo ahí.
- [ ] **Revisar RLS de `user_push_tokens`.**
- [ ] **Activar Google Analytics en el proyecto de Firebase** (Configuración → Integraciones) y confirmar que llegan datos desde una build de release.
- [ ] Error de TypeScript que ya existía en `CreateEventScreen` y errores de lint antiguos (variables sin usar en `auth.store.ts` y `RootNavigator.tsx`).
- [ ] El aviso "Error getting FCM token" en el simulador es normal (el simulador no recibe push). Hay que probar las notificaciones push en un iPhone real.

### Sin verificar
- El recordatorio de clase y los avisos semanales quedan programados, pero no se vieron llegar ni se probó abrir la app tocándolos.
- Ningún evento de analítica se ha visto todavía en la consola de Firebase.
- Nada se ha probado en Android.

---

## 🧪 Datos de prueba que hay que limpiar antes de lanzar
- Clases de horario y confesiones marcadas "(PRUEBA)".
- El evento "Noche de Networking y Emprendimiento" quedó marcado como destacado.
- Banner "Demo Patrocinador" en el Home.
- Usuario moderador de prueba en la tabla `moderators`.
- La cuenta de prueba de David tiene una contraseña de prueba.
