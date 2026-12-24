# Dirección visual: el valle vivo

Propuesta del 24 de diciembre de 2026. Prototipo: [prototipo-valle.html](prototipo-valle.html). Todavía no está en la app.

## La idea
CamPlus es para estudiantes de Sangolquí, así que la app **es el valle**. Al abrirla ves el cielo a la hora real y tu día dibujado como el camino del sol. Cada sección es un lugar con su propia escena, hecha con las mismas piezas.

La razón para volver es que siempre se ve distinta: cambia con la hora, con tus clases y con lo que publica la gente.

## Qué hace cada sección
| Sección | Escena | Qué comunica |
|---|---|---|
| Inicio | El valle; cada clase es un punto en el arco del sol y el colibrí mira hacia la siguiente | Qué te toca y cuánto falta |
| Eventos | Carteles; sin foto, la app dibuja uno único | Qué hay esta semana |
| Confesiones | Edificio de noche; cada confesión es una ventana encendida | Las que más gustan brillan más |
| Beneficios | Boletos que se cortan | Cómo usar el descuento |
| Viajes | La ruta vista desde arriba | Hora, precio y puestos libres |
| Mercado | Una feria: toldo por categoría, casas en arriendo y volantes de empleo | Precio, quién vende y cómo contactar |
| Planes | Bloques de color con un círculo por cupo | Hora y puestos libres |
| Horario | El camino del sol con las clases del día como paradas; debajo, cada clase es una parcela tan alta como dura | Hoy, el sol a la hora real |
| Perfil | Tu foto sobre el valle a la hora real; datos, intereses y ajustes | |

## Sistema
- **Formas:** cuarto de círculo, triángulo y círculo sobre una cuadrícula. De ahí salen carteles, íconos, campos y colibrí.
- **Color:** selva `#0B4A33`, maíz `#FFC629`, buganvilla `#E5316B`, cielo `#79C8F5`, noche `#17153B`, achiote `#F2552C`.
- **Letra:** League Spartan 800 grande para títulos; la del sistema para leer.
- **Movimiento:** solo donde cuenta algo (el sol, la ventana que se abre, el boleto que se corta). Se apaga con "Reducir movimiento".

## Referencias
- Colibrí y maíz como símbolos de Sangolquí ([El Comercio](https://www.elcomercio.com/afull/significado-monumento-colibri-sangolqui-independientedelvalle/)). El colibrí de la app es un dibujo propio, no una copia del monumento de Gonzalo Endara Crow.
- Sistemas modulares de Vanessa Zúñiga ([Communication Arts](https://www.commarts.com/columns/tinizaray)): referencia de método, sin tomar sus signos ni los de culturas originarias.
- Tide Guide, premio de diseño de Apple 2026 en gráficos, con paleta que sigue el cielo ([Apple](https://www.apple.com/newsroom/2026/06/apple-reveals-winners-of-the-2026-apple-design-awards/)).
- [Partiful](https://partiful.com) (eventos con carácter) y [!Boring](https://notbor.ing) (rutinas convertidas en algo lúdico).

## Herramientas
Versiones revisadas en npm el 24 de diciembre de 2026.

| Herramienta | Uso | Decisión |
|---|---|---|
| Skia 2.7.0 | Cielo, valle, carteles, brillo de ventanas | Sí. Pide React Native 0.78 y Reanimated 3.19 o más; tenemos 0.79 y 4.1. La 2.11 y posteriores piden worklets 0.7 (tenemos 0.6.1). Suma unos 6 MB en iOS y 4 MB en Android según su documentación |
| Reanimated 4 y Gesture Handler | Gestos y transiciones | Ya instaladas |
| react-native-haptic-feedback | Vibración al cortar un boleto o abrir una ventana | Sí |
| Rive | Colibrí con reacciones | Después: el archivo se anima en su editor |
| Lottie | Animaciones prefabricadas | No: su última versión pide React Native 0.84 |

## Riesgos
- Probar rendimiento en un Android de gama baja antes de extenderlo.
- Contraste del texto sobre el cielo a todas las horas.
- Confesiones necesita también una vista de lista, para lector de pantalla y para leer muchas seguidas.
- En Android falta registrar bien League Spartan.

## Estado

- **Inicio:** hecho en la rama `feature/valle-vivo` (24 dic 2026). Falta medirlo en un Android de gama baja.
- **Comunidad:** hecha en la misma rama (24 dic 2026): carteles, planes con asientos y edificio de confesiones.
- **Mercado:** hecho en la misma rama (24 dic 2026): puesto con toldo, calle de casas y volantes con tiras.
- **Beneficios:** hecho en la misma rama (24 dic 2026): boletos que se cortan y calle de tiendas con rótulo.
- **Viajes:** hecho en la misma rama (24 dic 2026): la ruta vista desde arriba, con la luz de la hora de salida, y los puestos dibujados.
- **Primera impresión:** hecha en la misma rama (24 dic 2026): el sol avanza contigo. Amanece en el Splash, la Bienvenida va de la mañana a la noche y cada paso de Registro y de la configuración inicial mueve el sol una parada.
- **Hechos también:** Mi horario y Mi perfil, con sus formularios, y los planes: detalle, crear, editar, Mis planes, participantes y comentarios. Cada plan es un cartel del color de su tipo.
- **Crear y editar evento:** hecho (24 dic 2026). Se llena sobre su propio cartel, que es el mismo que saldrá en Comunidad.
- **Crear y editar anuncio:** hecho (24 dic 2026). Se llena sobre su puesto, con el toldo del color de la categoría, o sobre su casa si es un arriendo.
- **Avisos y confirmaciones:** con `showDialog` (`components/Dialog.tsx`), nunca `Alert.alert`. Se llama igual. Un `<Modal>` nuevo que lo use necesita dentro `<DialogHost active={visible} />`.
- **Campos y hojas:** campos con radio 6; las hojas que suben, con una sola esquina grande.
- **Destacados en Inicio:** hechos (24 dic 2026). Carteles pegados con cinta en un muro; el patrocinador va en una franja debajo y nunca tapa el arte.
- **Secundarias:** hechas (24 dic 2026). Notificaciones con la fecha de cada aviso, Legales con índice, Eliminar cuenta con el sol que se pone al escribir la palabra, y Moderación con ventanas encendidas (visibles) y apagadas (ocultas).
- **Siguiente:** probar todo en un Android de gama baja, en un iPhone real y con VoiceOver.
