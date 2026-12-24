# Dirección visual: el valle vivo

La identidad de CamPlus desde el 24 de diciembre de 2026, ya en toda la app. Para hacer una pantalla con este estilo, ve la [guía de estilo](GUIA_DE_ESTILO.md). El [prototipo](prototipo-valle.html) quedó como referencia de la propuesta inicial.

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
| Perfil | Tu foto sobre el valle a la hora real; datos, intereses y ajustes | Quién eres en CamPlus |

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
| Skia 2.7.0 | El valle y el colibrí | Sí. Pide React Native 0.78 y Reanimated 3.19 o más; tenemos 0.79 y 4.1. La 2.11 y posteriores piden worklets 0.7 (tenemos 0.6.1). Suma unos 6 MB en iOS y 4 MB en Android según su documentación |
| react-native-svg | Carteles, casas, rutas e íconos | Ya instalada. Es la opción por defecto para dibujar |
| Reanimated 4 y Gesture Handler | Gestos y transiciones | Ya instaladas |
| react-native-haptic-feedback | Vibración al cortar un boleto o abrir una ventana | Sí |
| Rive | Colibrí con reacciones | Después: el archivo se anima en su editor |
| Lottie | Animaciones prefabricadas | No: su última versión pide React Native 0.84 |

## Riesgos
- Probar rendimiento en un Android de gama baja antes de extenderlo.
- Contraste del texto sobre el cielo a todas las horas.
- En Android falta registrar League Spartan: los títulos salen con la letra del sistema.

## Estado

Todo está en `main` desde el 24 de diciembre de 2026, probado solo en el simulador de iOS.

- **Inicio:** el valle, confesiones, carteles de Destacados en un muro (el patrocinador va en una franja debajo y nunca tapa el arte) y beneficios. Un botón fijo abre Mi horario.
- **Comunidad:** carteles, planes con asientos y edificio de confesiones. Cada plan es un cartel del color de su tipo.
- **Mercado:** puesto con toldo, calle de casas y volantes con tiras.
- **Beneficios:** boletos que se cortan y calle de tiendas con rótulo.
- **Viajes:** la ruta vista desde arriba, con la luz de la hora de salida, y los puestos dibujados.
- **Primera impresión:** el sol avanza contigo. Amanece en el Splash, la Bienvenida va de la mañana a la noche y cada paso del registro y de la configuración inicial mueve el sol.
- **Formularios:** el evento se llena sobre su cartel, el plan sobre el suyo y el anuncio sobre su puesto o su casa.
- **Secundarias:** Notificaciones con la fecha de cada aviso, Legales con índice, Eliminar cuenta con el sol que se pone al escribir la palabra, y Moderación con ventanas encendidas (visibles) y apagadas (ocultas).
- **Falta:** probar en un Android de gama baja y en un iPhone real.
