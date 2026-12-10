# CamPlus — Estrategia de Monetización y Roadmap

> App para estudiantes de la ESPE Sangolquí: beneficios de negocios locales, marketplace, eventos, planes y viajes compartidos.

> **Estado actual:** ver [AVANCES_Y_PENDIENTES.md](AVANCES_Y_PENDIENTES.md).

## ⚠️ Antes de todo: la marca

- **No presentar CamPlus como "la app oficial de la ESPE".** La universidad pertenece a las Fuerzas Armadas y protege su marca.
- Usar nombre y logo propios (CamPlus), sin escudo ni logos institucionales.
- Opcional: buscar un convenio formal (bienestar estudiantil / asociación de estudiantes) para obtener datos oficiales: calendario académico, horarios y eventos.

## Principio clave

**El estudiante paga poco; los negocios pagan más.** El activo de CamPlus es una audiencia universitaria concentrada en Sangolquí / San Rafael. Eso es lo que se vende a restaurantes, copiadoras, arrendadores, gimnasios, bares, academias y empresas.

---

## Fuentes de ingreso (de más fácil a más difícil)

### 1. Negocios locales destacados ⭐ (empezar aquí)
- Perfil destacado (aparece primero y con insignia "Destacado"), cupones y promos.
- **Precio:** $15–40/mes por negocio.
- **Ejemplo:** 20 negocios × $25 = **unos $500/mes**.
- Cobro inicial por transferencia o DeUna; no requiere pasarela de pagos.
- **Estado en la app:** ✅ Establecimientos y promociones existen. ✅ *Nuevo:* campos `isFeatured`, `featuredUntil` y `sponsorTier`, orden "destacados primero" e insignia.

### 2. Eventos
- Las asociaciones y clubes publican gratis.
- Venta de entradas: comisión del 5–10% o $0.50 por entrada.
- Los organizadores externos (discotecas, productoras) pagan por destacar su evento.
- **Estado:** ✅ Eventos existen. ✅ *Nuevo:* columnas `is_featured` y `ticket_url` en la base de datos (el precio ya existe en `precio`). ⏳ Venta de entradas dentro de la app (fase 3).

### 3. Marketplace
- Publicar es gratis.
- Cobrar por **destacar**: subir un anuncio por $0.50–1, o ponerlo al tope 7 días por $2.
- **Arriendos** (cuartos y departamentos cerca del campus): los arrendadores pagan $10–20 por publicar.
- **Estado:** ✅ Marketplace existe. ✅ *Nuevo:* categoría **Arriendos** (`HOUSING`), anuncios destacados con insignia, botón "Contactar" por WhatsApp funcional y precios en USD (antes mostraba pesos colombianos).

### 4. Prácticas y empleo
- Las empresas pagan $20–50 por publicar pasantías o empleos para estudiantes.
- Es el ingreso más escalable a futuro.
- **Estado:** ✅ *Nuevo:* tabla `job_postings` y pantalla **Empleos y Prácticas** (filtros por tipo, destacados, botón Postular), con acceso desde Home.

### 5. Premium para estudiantes (opcional)
- $1–2/mes o unos $10/semestre (el cobro por semestre encaja con la vida del estudiante).
- Incluiría: sin anuncios, banco de exámenes y apuntes, alertas, calculadora de promedio, horario y cupones exclusivos.
- No es el ingreso principal.
- **Estado:** ⏳ Fase 3. ✅ *Nuevo:* columnas `is_premium` y `premium_until` en `profiles`, ya preparadas.

### 6. Patrocinios grandes
- Bancos, operadoras (Claro, CNT) y bebidas energéticas: $200–1,000/mes por "presentado por".
- Requiere métricas de usuarios demostrables.
- **Estado:** ✅ Banners en Home. ✅ *Nuevo:* campos `sponsorName`, `linkUrl`, `startsAt` y `endsAt` en banners; el banner abre su enlace al tocarlo.

### Base para vender: métricas 📊
Para cobrarle a un negocio hay que mostrarle **cuántos estudiantes vieron y tocaron su anuncio**.
- ✅ *Nuevo:* tabla `engagement_events` y servicio `analytics.service.ts`, que registran impresiones, clics y contactos de banners, establecimientos, productos y empleos.
- ✅ *Nuevo:* vista `engagement_summary_30d`, un resumen de 30 días por anuncio para armar reportes a clientes (solo admin).

---

## Plan de retención 🔁

> **Lo diario retiene, lo social engancha y lo ocasional monetiza.** Hoy CamPlus tiene mucho de lo ocasional (beneficios, arriendos, empleos) y le falta lo diario. Sin retención no hay audiencia que vender.

### Metas

| | Día 1 | Día 7 | Día 30 |
|---|---|---|---|
| Promedio de todas las apps | ~25% | ~8% | ~4% |
| Apps sociales (mediana) | ~40% | ~18% | ~12% |
| Apps sociales (las mejores) | 50–60% | 25–30% | 15–20% |
| **Meta CamPlus** | **≥ 40%** | **≥ 20%** | **≥ 15%** |

Benchmarks orientativos (UXCam 2026; las fuentes no coinciden). La métrica norte es **20–30% del campus activo cada semana**. En un campus, la densidad pesa más que el tamaño.

### Diagnóstico: cada función según la retención

| Función | Frecuencia de uso | Aporte a la retención |
|---|---|---|
| Eventos y planes | Semanal | 🟢 Bueno |
| Viajes compartidos | Diario (para quien viaja) | 🟢 Muy bueno, en un nicho |
| Beneficios de negocios | Ocasional | 🟡 Monetiza, pero no crea hábito |
| Marketplace y arriendos | Ocasional (por inicio de semestre) | 🟡 Lo mismo |
| Empleos | Ocasional | 🟡 Lo mismo |
| Confesiones | Diario | 🟢 Engancha · 🔴 riesgo de toxicidad |
| **Horario y calendario académico** | **Diario** | ✅ Horario · ❌ falta calendario académico oficial |
| **Notificaciones de engagement** | — | ✅ Locales (resumen, planes, beneficio) + push semanal a inactivos |
| **Métricas de retención** | — | ✅ Mixpanel (eventos y cohortes) |

### Acciones, por impacto

1. [x] **"Mi día" en Home** *(horario personal + recordatorio local 15 min antes; falta calendario académico oficial)*: horario de clases y calendario académico. Es la razón diaria para abrir la app, y el beneficio de un negocio aparece justo debajo, donde sí lo ven. Es lo que más usan las apps universitarias con más uso (Ohio State reporta más de 42k usuarios diarios; Illinois, el 87% de su pregrado).
2. [x] **Notificaciones con propósito** *(locales, planificadas en el teléfono: resumen semanal, planes del fin de semana y un beneficio; máximo 3 por semana, con preferencias. Push semanal desde el servidor para recuperar inactivos: escrita, falta activarla)*, máximo 3–4 por semana:
   - "Tu clase de Cálculo empieza en 15 min".
   - "3 eventos este fin de semana".
   - "Nuevo beneficio cerca del campus".

   Según Braze, una sola notificación útil la primera semana se asocia a un +71% de retención a dos meses.
3. [x] **Onboarding con "momento ajá"** *(tras el primer login: planes y negocios según intereses, primera clase y permiso de avisos)*: el estudiante elige carrera e intereses y, en menos de 60 segundos, ve eventos y beneficios para él.
4. [x] **Moderación de confesiones** *(confesiones anónimas creadas con filtro de insultos y datos personales, límite de 5 al día, reportes y ocultado automático a los 3; panel de moderación en la app para moderadores, sin ver al autor, y bloqueo de 7 días a quien acumule 3 eliminadas)* antes de crecer: botón de reportar y ocultado automático tras 3 reportes. La lección de Yik Yak: el contenido tóxico hizo que universidades la bloquearan, y cambiar lo que los usuarios amaban (el anonimato) la terminó de matar.
5. [x] **Medir con Mixpanel** *(antes Firebase Analytics)*: cohortes semanales de día 1, día 7 y día 30, y pantallas más usadas. *(Hecho: pantallas, login/registro, onboarding paso a paso, horario, confesiones, accesos del Home y contenido abierto. Propiedades de usuario: carrera, número de intereses y si usa horario. Solo se envía en builds de release.)*
6. [ ] **Lanzamiento por embajadores, como Fizz:** 1–2 por carrera, con incentivos (los negocios socios pueden regalar productos), y un **pico fuerte en cada inicio de semestre** para compensar a los que se gradúan.

### Referentes

- **Fizz (EE. UU.):** dice que el 50–60% de sus usuarios en cada campus entra todos los días, y que el 30% de los activos crea contenido. Se lanzó con embajadores y regalos. Su debilidad es la misma que tendría CamPlus: cada año se van los que se gradúan.
- **Yik Yak:** creció por lo anónimo y murió por falta de moderación y por pelearse con las universidades.

### Validar con negocios desde el día 1

No esperar a ser grande para cobrar. Ofrecer a 5–10 negocios cercanos ser **socios fundadores** (gratis o $5–10/mes) a cambio de un beneficio exclusivo para estudiantes. Eso valida el interés, le da al estudiante una razón para abrir la app y deja casos de éxito para vender después a precio completo.

```
Utilidad para estudiantes → uso semanal → audiencia medible
        ↑                                        ↓
  más beneficios y ofertas  ←  negocios pagan por llegar a ella
```

**Fuentes:** [UXCam](https://uxcam.com/blog/mobile-app-retention-benchmarks/) · [Getstream](https://getstream.io/blog/user-retention/) · [Phiture](https://phiture.com/mobilegrowthstack/managing-retention-rate-benchmarks-and-expectations/) · [TechCrunch – Fizz](https://techcrunch.com/2023/08/10/insiders-bet-more-on-fizz-a-social-network-that-has-now-bubbled-up-at-80-college-campuses) · [WebProNews – Fizz](https://www.webpronews.com/fizz-surges-to-3-5m-monthly-users-on-300-north-american-campuses/) · [Inside Higher Ed – Yik Yak](https://insidehighered.com/news/2016/12/19/students-lose-interest-yik-yak-relief-administrators) · [Failory – Yik Yak](https://www.failory.com/cemetery/yik-yak) · [Braze](https://www.braze.com/blog/app-engagement-6-stats/) · [Airship](https://www.airship.com/blog/the-power-of-app-onboarding-5-stats-to-know-to-build-habits-from-day-1/) · [Ohio State](https://it.osu.edu/news/2023/11/16/how-ohio-state-app-enhances-student-experience) · [Illinois](https://m.illinois.edu/using-the-app/data-insights/)

---

## Roadmap

### Fase 1 — Meses 0–3: crecer, sin cobrar
**Objetivo:** que los estudiantes **abran la app cada semana**.
- [ ] Información útil: calendario académico, horarios, transporte y menú del comedor.
- [x] Retención: "Mi día", notificaciones con propósito, onboarding, moderación de confesiones y cohortes en Mixpanel (ver *Plan de retención*).
- [x] Enlaces compartibles de planes, eventos y productos (crecimiento por WhatsApp).
- [x] Dominios de correo permitidos para registrarse (`allowed_email_domains` en Firebase Remote Config).
- [ ] 5–10 negocios socios fundadores + embajadores por carrera.
- [x] Eventos y planes.
- [x] Marketplace + categoría Arriendos.
- [x] Métricas de uso (engagement_events).
- [ ] Alianza con la asociación de estudiantes y los clubes (traen usuarios).
- [ ] Meta: 20–30% de los estudiantes activos cada semana.

### Fase 2 — Meses 3–6: primeros ingresos
- [x] Establecimientos destacados (insignia + orden).
- [x] Productos destacados en el marketplace.
- [x] Bolsa de empleo y prácticas.
- [x] Banners de patrocinadores con enlace y fechas.
- [ ] Panel o reporte mensual para negocios (consultar `engagement_summary_30d`).
- [ ] Kit de ventas: PDF con métricas + tabla de precios.
- [ ] Cobro manual (transferencia / DeUna).

### Fase 3 — Mes 6 en adelante
- [ ] Venta de entradas dentro de la app (Payphone o Kushki).
- [ ] "Destacar mi anuncio" autogestionado desde la app.
- [ ] Premium estudiantil.
- [ ] Patrocinios grandes.
- [ ] Replicar en otras universidades: UCE, EPN, USFQ.

## Pagos en Ecuador
- **Inicio:** transferencia o **DeUna** (Banco Pichincha) para cobrar a negocios.
- **Después:** **Payphone** o **Kushki** para entradas y destacados.
- Las compras digitales dentro de la app (premium) pagan una comisión del 15–30% a Apple y Google. Los servicios físicos (entradas, arriendos) pueden usar una pasarela propia.

## Tabla de precios sugerida

| Producto | Precio |
|---|---|
| Establecimiento destacado | $25/mes (básico) · $40/mes (premium + banner rotativo) |
| Banner en Home | $50–150/mes según posición |
| Producto destacado (7 días) | $2 |
| Publicación de arriendo | $10–20 por 30 días |
| Oferta de empleo o pasantía | $20–50 por 30 días (destacada +$15) |
| Evento destacado | $10–30 por evento |
| Premium estudiante | $1.99/mes · $9.99/semestre |

## Proyección (supuestos)
Supuestos: unos 15–20k estudiantes en el campus (verificar) y 20–30% de uso semanal. Con negocios, arriendos, eventos y empleos se proyectan **$1,000–3,000/mes**: un buen negocio local, que escala al replicarlo en otras universidades.

## Riesgo principal
La amenaza no es la monetización, es la **adopción**: hoy los estudiantes usan grupos de WhatsApp e Instagram. CamPlus tiene que ser **más útil que el grupo de WhatsApp** en algo concreto: arriendos, eventos o información académica.

---

## Notas técnicas de la implementación

| Pieza | Archivo |
|---|---|
| Migración SQL | `supabase-migration/monetization_v1.sql` |
| Métricas | `src/services/analytics.service.ts` |
| Utilidad "destacado" y formato USD | `src/core/utils/monetization.ts` |
| Empleos | `src/features/jobs/**` |
| Marketplace (Arriendos, destacados, WhatsApp) | `src/features/marketplace/**`, `PostScreen.tsx`, `CreatePostScreen.tsx` |
| Establecimientos destacados | `src/features/establishments/**` |
| Banners con enlace | `src/features/marketing/**`, `HomeScreen.tsx` |

**Cómo marcar algo como destacado (por ahora, a mano desde Supabase):**
```sql
UPDATE establishments SET "isFeatured" = true, "featuredUntil" = now() + interval '30 days', "sponsorTier" = 'BASIC' WHERE id = '...';
UPDATE products SET "isFeatured" = true, "featuredUntil" = now() + interval '7 days' WHERE id = '...';
```

**Reporte para un cliente:**
```sql
SELECT * FROM engagement_summary_30d WHERE entity_id = '<id del establecimiento>';
```
