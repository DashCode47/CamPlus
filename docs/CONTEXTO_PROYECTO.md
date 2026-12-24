# CamPlus — Contexto del proyecto para la auditoría de UI y UX

> Escrito el 24 de diciembre de 2026 a partir del código, los documentos de `docs/` y un recorrido por la app en el simulador (iPhone 17).
>
> Este documento describe **qué es la app hoy**. No propone soluciones: eso sale de la auditoría. Para el estado de cada tarea ver [AVANCES_Y_PENDIENTES.md](AVANCES_Y_PENDIENTES.md); para el negocio, [MONETIZACION_ROADMAP.md](MONETIZACION_ROADMAP.md).

## 1. Qué es CamPlus

CamPlus es una app móvil para estudiantes de la ESPE Sangolquí (Ecuador). Reúne lo que hoy se resuelve en grupos de WhatsApp e Instagram: el horario de clases, planes y eventos, confesiones anónimas, compra y venta, arriendos, empleos, descuentos en negocios cercanos y viajes compartidos.

- **Plataformas:** iOS y Android con el mismo código. Solo se ha probado en el simulador de iOS; en Android, nada todavía.
- **Etapa:** antes del lanzamiento. La base de datos tiene contenido de prueba mezclado con contenido real.
- **Marca:** no es la app oficial de la universidad y no debe parecerlo (sin escudo ni logos institucionales).
- **Idioma:** español de Ecuador, con trato de "tú". Precios en dólares.

### Objetivos del negocio

1. **Que el estudiante vuelva cada semana.** La meta es que el 20–30% del campus la use semanalmente, con retención de al menos 40% al día 1, 20% al día 7 y 15% al día 30.
2. **Vender esa audiencia a negocios locales:** negocios, productos, eventos y empleos destacados, y banners. El estudiante paga poco o nada.

La idea que ordena el producto es: *lo diario retiene, lo social engancha y lo ocasional monetiza*. El riesgo principal es la adopción: la app tiene que ser más útil que el grupo de WhatsApp.

## 2. Quién la usa

| Usuario | Qué busca | Dónde pasa más tiempo |
|---|---|---|
| Estudiante que consulta | Ver su próxima clase, qué hay hoy, dónde hay descuento | Inicio, Comunidad, Beneficios |
| Estudiante que organiza | Armar un plan o publicar un evento y llenar los cupos | Comunidad |
| Estudiante que vende o arrienda | Que le escriban por WhatsApp | Mercado |
| Conductor / pasajero | Compartir gastos en la ruta casa–campus | Viajes |
| Moderador | Revisar confesiones reportadas | Comunidad → Moderación |
| Negocio o empresa | Visibilidad y contactos medibles | No usa la app: lo gestiona el equipo desde el panel web |

> Estos perfiles se deducen de las funciones de la app. No hay entrevistas ni datos de uso que los confirmen.

## 3. Mapa de la app

```
Splash
├── Bienvenida (3 láminas) → Iniciar sesión ⇄ Registro
└── App (barra inferior de 5 pestañas)
    ├── Inicio
    │   ├── Mi perfil → Notificaciones
    │   ├── Mi horario
    │   ├── Notificaciones (ajustes, no una bandeja)
    │   └── Configuración inicial (una vez, tras el primer ingreso)
    ├── Comunidad:  Eventos · Planes · Confesiones
    │   ├── Detalle de evento · Crear evento
    │   ├── Detalle del plan (hoja) · Nuevo plan (hoja) · Comentarios del plan
    │   ├── Mis planes → Crear, editar, participantes
    │   └── Moderación (solo moderadores)
    ├── Mercado:  Productos · Arriendos · Empleos  (+ Guardados en el encabezado)
    │   └── Detalle · Crear publicación
    ├── Beneficios:  Descuentos · Lugares
    │   └── Detalle del beneficio · Ficha del negocio (hoja)
    └── Viajes:  Busco viaje · Ofrezco viaje
        └── Detalle · Crear · Editar · Solicitudes · Mis viajes · Calificar conductor
```

Son **30 pantallas**, más hojas y ventanas emergentes. Regla de organización vigente: cada función vive en un solo lugar.

Los nombres internos no coinciden con los visibles: la pestaña Beneficios es `posts`, Comunidad es `events`, Mercado es `marketplace` y Viajes es `rides`.

## 4. Funciones por módulo

### Acceso y primera vez
- **Bienvenida:** tres láminas (beneficios, compra y venta, viajes). No menciona el horario, los planes ni las confesiones.
- **Registro:** nombre, correo, contraseña, carrera, género, de 1 a 5 intereses y aceptar términos. Los dominios de correo permitidos se controlan desde Firebase. Al terminar, vuelve a Iniciar sesión.
- **Configuración inicial:** intereses (si faltan) → planes y negocios "para ti" → primera clase del horario → permiso de notificaciones. Se puede saltar.

### Inicio
En este orden: saludo con resumen del día, **Mi día** (clase actual o siguiente), **Confesiones** más gustadas, **Destacados** (banners pagados) y **Beneficios para ti**.

### Mi horario
Clases por día, con materia, hora, aula, docente y color. Detecta choques y avisa 15 minutos antes. El estudiante carga todo a mano; no hay conexión con la universidad.

### Comunidad
- **Eventos:** carrusel de próximos, tira de fechas con eventos y lista del día. Cualquiera puede crear uno, pero solo se publica cuando un administrador lo aprueba; mientras tanto su autor lo ve "En revisión". Se puede confirmar asistencia, abrir el lugar en Maps y compartir.
- **Planes:** encuentros informales creados por estudiantes (deporte, café, estudio, fiesta, videojuegos y otros), para los próximos 14 días, con cupos y aprobación opcional. Quien participa puede comentar en tiempo real.
- **Confesiones:** anónimas de verdad: ni los moderadores ven al autor. Máximo 500 caracteres y 5 al día, con filtro automático, me gusta y reporte. Se ocultan solas a los 3 reportes.

### Mercado
- **Productos y arriendos:** fotos, precio, categoría y contacto. La conversación sigue en **WhatsApp**; no hay chat ni pago en la app. Precio $0 se muestra como "Consultar". Se pueden guardar y compartir.
- **Empleos:** los publica el equipo de CamPlus. Al tocar una oferta se despliega el detalle con "Postular", que abre un enlace o un correo.

### Beneficios
- **Descuentos:** promociones vigentes por categoría. Son informativas: no hay cupón ni código para canjear en el local.
- **Lugares:** directorio de negocios con WhatsApp, web, Instagram y TikTok.

### Viajes
El conductor publica origen, destino, hora, cupos y precio; el pasajero busca y reserva; el conductor acepta o rechaza. El contacto es por WhatsApp y el pago, por fuera.

### Notificaciones
- **Programadas en el teléfono:** clases, resumen del domingo, fin de semana (jueves) y un beneficio (martes). Máximo 3 por semana sin contar las clases. Cada tipo se apaga por separado.
- **Desde el servidor:** actividad en planes, reportes para moderadores y un aviso semanal a inactivos.

### Fuera de la app
- **Panel web (`admin/`):** usuarios, moderación, aprobación de eventos, negocios, banners, empleos y métricas.
- **Sitio de enlaces (`links/`):** vista previa de lo compartido para quien no tiene la app.

## 5. Recorridos clave

Son los que conviene evaluar primero, porque sostienen la retención o los ingresos.

| # | Recorrido | Termina bien cuando | Por qué importa |
|---|---|---|---|
| 1 | Instalar → bienvenida → registro → iniciar sesión → configuración inicial → Inicio | Ve algo útil para él en menos de un minuto | Retención del día 1 |
| 2 | Abrir la app → ver la próxima clase | Lo sabe sin tocar nada | Hábito diario |
| 3 | Cargar el horario completo | Termina todas sus materias | Sin horario, "Mi día" queda vacío |
| 4 | Comunidad → Planes → crear o unirse | Hay gente confirmada | Vínculo social semanal |
| 5 | Inicio → Confesiones → leer, reaccionar o confesar | Interactúa sin temor a ser identificado | Uso diario |
| 6 | Mercado → producto → WhatsApp | Se abre el chat con el vendedor | Contactos medibles |
| 7 | Beneficios → descuento → ir al local | Sabe cómo usarlo | Lo que se vende a los negocios |
| 8 | Viajes → buscar → reservar → coordinar | El conductor acepta | Uso diario de nicho; exige confianza |

## 6. Sistema visual actual

> **Desde el 24 dic 2026** hay componentes compartidos en `src/components/ui/`, una regla de tipografía y una escala de grises (ver "Etapa 2" en [AVANCES_Y_PENDIENTES.md](AVANCES_Y_PENDIENTES.md)). Lo que sigue describe la app antes de ese cambio.

### Lo definido
| Elemento | Valor |
|---|---|
| Color principal | Verde `#105A39` |
| Acento | Amarillo `#F7B634` (destacados, descuentos) |
| Texto principal | `#131413` |
| Fondos | `#F6F8F7` en la mayoría de las pestañas; `#F5F5F5` también es frecuente |
| Éxito / error | `#16965D` / `#E63E2F` |
| Tipografía | League Spartan |
| Radios | 8, 12, 16 y 24 |
| Íconos | Material Community Icons, más emojis en Planes |

Se define en `src/config/` (`colors.ts`, `fonts.ts`, `globalStyles.ts`, `theme.ts`). No hay modo oscuro.

### Componentes compartidos
- `ScreenHeader`: encabezado común, usado en 19 pantallas.
- `SegmentedControl`: selector de secciones de las pestañas.
- `AnimatedNavigator`: barra inferior flotante con nombres.
- `SuccessModal`, `ErrorModal`, `ConfirmationModal`, `FormInput`, `FormTextArea`, `CategoryPickerModal`, `FormattedText`.

**No existen** como componentes compartidos: botón, tarjeta, chip de filtro, estado vacío, estado de carga ni selector de fecha y hora. Cada pantalla los resuelve por su cuenta.

### Lo que hay en el código
Medido en los 84 archivos `.tsx` de `features`, `components` y `navigation`:

| Qué | Medida |
|---|---|
| Colores hexadecimales distintos escritos a mano | 135 (892 usos, frente a 993 usos de `colors`) |
| Tamaños de letra distintos | 19, de 9 a 44 |
| Radios de borde distintos | 41 |
| Archivos con estilos de texto que usan League Spartan | 20 de 70; el resto cae en la fuente del sistema |
| Etiquetas de accesibilidad | 32 menciones, para 342 elementos que se pueden tocar |
| Avisos al usuario | Conviven la alerta del sistema (13 archivos) y las ventanas propias (10 pantallas o secciones) |

Los conteos son búsquedas de texto: sirven para dimensionar, no como cifra exacta.

[UI_UX_GUIDE.md](UI_UX_GUIDE.md) sirve como referencia de colores y tipografía, pero su sección sobre el Inicio es antigua. [LISTA_PANTALLAS.md](LISTA_PANTALLAS.md) describe una versión anterior de la app, con pantallas que ya no existen.

## 7. Puntos ya detectados

Aparecieron al preparar este documento y están confirmados en el código. Son el punto de partida de la auditoría, no su resultado.

### La app muestra algo que no es cierto
- **Perfil:** "Miembro desde Enero 2024" es un texto fijo, igual para todos. ✅ *Corregido el 24 dic 2026.*
- **Perfil:** la etiqueta "Correo institucional" aparece con cualquier correo, también uno de Hotmail.
- **Solicitudes de viaje:** todos los pasajeros salen como "Universidad de Ejemplo". ✅ *Corregido el 24 dic 2026.*
- **Detalle de viaje:** el botón "Verificado" aparece en todos los conductores sin que se verifique nada. Es delicado, porque es una señal de seguridad. ✅ *Corregido el 24 dic 2026.*
- **Detalle del beneficio:** las condiciones ("No acumulable con otras promociones") son un texto fijo.

### Pide datos que no guarda
- **Crear viaje:** modelo, color y placa del auto se descartan. El detalle muestra solo la palabra "Vehículo". ✅ *Corregido el 24 dic 2026.*
- **Crear publicación:** el método de pago se descarta. ✅ *Corregido el 24 dic 2026.*

### Botones que no hacen nada o no conservan el cambio
- **Iniciar sesión:** "¿Olvidaste la contraseña?" y "Guardar contraseña". Hoy no hay forma de recuperar una cuenta desde la app. ✅ *Corregido el 24 dic 2026.*
- **Registro:** "términos y condiciones" no abre ningún texto, aunque es obligatorio aceptarlos. ✅ *Corregido el 24 dic 2026.*
- **Detalle del beneficio:** Compartir no hace nada y el corazón de favorito se pierde al salir.
- **Solicitudes de viaje:** "Compartir viaje".

### Funciones incompletas o sin acceso
- **Calificar conductor** existe, pero ninguna pantalla lleva a ella. ✅ *Corregido el 24 dic 2026.*
- **Entradas de eventos:** el enlace de compra se guarda en la base, pero ninguna pantalla lo muestra.
- **Publicaciones y eventos propios:** la app no ofrece editarlos ni borrarlos.
- **Reportar** solo existe en Confesiones; no en productos, planes, viajes ni usuarios.
- **Eliminar la cuenta** no está disponible. Apple lo exige a las apps que permiten crear cuentas, así que puede frenar la publicación. ✅ *Corregido el 24 dic 2026.*
- **Crear un plan** tiene dos formularios distintos: la hoja rápida de Planes y la pantalla larga de Mis planes.

### Visto en el recorrido
- El encabezado cambia de altura entre secciones de una misma pestaña (Comunidad y Mercado) según tenga o no botón a la derecha, y el selector salta unos puntos.
- El botón "+" tapa parte de las tarjetas en Eventos y Productos.
- En el perfil, el género lleva siempre el símbolo femenino, también con "Masculino".
- En "Próximamente", el evento del 18 de febrero sale antes que el del 4: se ordena por destacado y asistentes, no por fecha.

## 8. Cómo leer la app durante la auditoría

- **Hay datos de prueba:** confesiones y empleos con "(PRUEBA)", el banner "Demo Patrocinador" y eventos de ejemplo. No juzgar el contenido, sí cómo se ve la app con poco contenido.
- **Los estados vacíos importan:** al lanzar habrá pocos planes y viajes. Hoy, por ejemplo, Planes y Viajes se ven vacíos.
- **La cuenta del simulador es de moderador:** un estudiante no ve el escudo de Moderación.
- **Hay una sola base de datos**, que será la de producción. Las pruebas que escriban datos se hacen con las cuentas de prueba.

### Límites que condicionan las soluciones
- Sin pagos dentro de la app: se cobra por fuera.
- El contacto entre personas es por WhatsApp.
- El anonimato de las confesiones no se negocia.
- Lo pagado siempre debe distinguirse como destacado o patrocinado.
- React Native 0.79 con React Native Paper y Reanimated; iOS 15.1 y Android 7 o superior.

## 9. Alcance propuesto de la auditoría

1. **Recorridos clave** (sección 5): pasos, fricción, claridad y qué pasa cuando algo falla.
2. **Confianza:** datos falsos, botones sin efecto y señales de seguridad (sección 7).
3. **Consistencia visual:** tipografía, color, espacios, botones, tarjetas y avisos.
4. **Accesibilidad:** contraste, tamaño del texto y de las zonas táctiles, lector de pantalla y texto ampliado.
5. **Textos:** tono, mayúsculas, ortografía y mensajes de error.
6. **Estados:** vacío, cargando, sin conexión, error y mucho contenido.

Cada hallazgo se registra con pantalla, captura, problema, impacto, gravedad (crítica, alta, media o baja) y propuesta.

### Por definir antes de empezar
- ¿Hay fecha de lanzamiento? Define qué se arregla antes y qué después.
- ¿Se audita también Android? No se ha probado y puede traer problemas propios.
- ¿El panel web entra en la auditoría o solo la app de estudiantes?
- ¿Se puede hablar con 3 a 5 estudiantes? Es la única forma de validar los perfiles de la sección 2.
