# Guía de estilo: "El valle vivo"

Cómo hacer o cambiar una pantalla de CamPlus para que se vea como las demás. La idea detrás del diseño está en [DIRECCION_VISUAL.md](DIRECCION_VISUAL.md).

Sacada del código el 24 de diciembre de 2026. Si no coinciden, manda el código: corrige esta guía en el mismo cambio.

## Para una pantalla nueva

1. **Dale un acceso fijo.** Tiene que haber un botón que esté siempre, no solo en ciertos momentos. Pasó con Mi horario y con Editar viaje: su único botón cambiaba según el día o las solicitudes, y no había forma de entrar.
2. **Busca su escena.** Cada sección es un lugar del valle. Reutiliza la suya antes de inventar otra (ver [Escenas](#escenas)).
3. **Arma la base:** un `View` con fondo `valley.papel`, `ScreenHeader` arriba y 20 de margen a los lados.
4. **Si se abre desde otra pantalla,** llama a `useHideNavbar(true)` y pasa `onBack` al encabezado.
5. **Resuelve los cuatro estados:** cargando, vacío (`EmptyState`), error (`LoadError`) y con contenido.
6. **Usa los componentes compartidos** y revisa la [lista final](#antes-de-darla-por-terminada).

## Color

En `src/config/colors.ts`. Para lo nuevo, usa `valley`:

| Nombre | Valor | Para qué |
|---|---|---|
| `selva` | `#0B4A33` | Botón principal, bandas, lo seleccionado |
| `maiz` | `#FFC629` | Precio y la acción que más importa de la pantalla |
| `buganvilla` | `#E5316B` | Acento y colores de categoría |
| `cielo` | `#79C8F5` | Acento y colores de categoría |
| `noche` | `#17153B` | Confesiones y escenas de noche |
| `achiote` | `#F2552C` | Acento y colores de categoría |
| `tinta` | `#04130C` | Títulos y texto sobre claro o sobre `maiz` |
| `papel` | `#F3F6F9` | Fondo de las pantallas |

- **Texto secundario:** `#4C5A53`, o `colors.textSecondary`. `colors.textMuted` (`#6B7280`) es el gris más claro permitido para texto.
- **Error junto a un campo:** `#B42318`. **Botón de borrar:** la variante `danger` de `Button`.
- **`colors.primary` y `colors.accent`** son la paleta anterior. Siguen en uso, pero no los elijas para algo nuevo.
- **El color de una categoría** va siempre con su color de texto (`ink`). Están en `CATEGORY_LOOKS` (Mercado), `PROMOTION_LOOKS` (Beneficios) y `PLAN_CATEGORIES` (Planes). Si el fondo puede ser cualquiera, `inkOn(color)` elige el texto que se lee.
- No hay modo oscuro. Lo oscuro es una escena: Confesiones usa `dark` en `ScreenHeader` y `SegmentedControl`.

## Letra

Usa siempre `Text` y `TextInput` de `src/components/ui/Text.tsx`, nunca los de `react-native`. Pon solo `fontSize` y `fontWeight`: la letra se elige sola. De 18 en adelante sale League Spartan; debajo, la del sistema.

| Uso | Tamaño | Grosor |
|---|---|---|
| Título de pestaña (lo pone `ScreenHeader`) | 34 | 800 |
| Título de sección | 26 | 800 |
| Título de pantalla interna (lo pone `ScreenHeader`) | 23 | 800 |
| Botón | 16 | 700 |
| Texto | 14 a 16 | 400 a 600 |

Los datos que se buscan de un vistazo, como la hora o el precio, van grandes.

## Formas

La firma del diseño es **una sola esquina grande**; las otras quedan casi rectas.

| Pieza | Esquinas | Grande |
|---|---|---|
| Campo de texto | 6 | ninguna |
| Botón | 6 | arriba a la derecha, 24 |
| Botón del encabezado (44 × 44) | 6 | arriba a la derecha, 22 |
| Filtro (`Chip`) | 4 | arriba a la derecha, 18 |
| Tarjeta | 4 o 6 | una, de 28 a 48 |
| Hoja que sube | 6 | arriba a la derecha, 48 |
| Banda de color de un detalle | 0 | abajo a la derecha, 64 |

- No uses `globalStyles.borderRadius`: son las medidas anteriores.
- Los dibujos salen de cuartos de círculo, triángulos y círculos sobre una cuadrícula.
- Separa con espacio y color antes que con sombras.

## Componentes

| Necesitas | Usa | Dónde |
|---|---|---|
| Encabezado y sus botones | `ScreenHeader`, `HeaderButton` | `src/components/ScreenHeader.tsx` |
| Cambiar de sección (2 a 4) | `SegmentedControl` | `src/components/` |
| Botón | `Button`: `primary`, `secondary`, `danger` | `src/components/ui/` |
| Campo con etiqueta, ayuda y error | `FormField` con un `TextField` dentro | `src/components/ui/` |
| Filtrar una lista | `Chip` | `src/components/ui/` |
| Elegir una respuesta en un formulario | `ChoiceChip` | `src/components/ui/` |
| Lista vacía | `EmptyState`, con una acción si se puede hacer algo | `src/components/ui/` |
| Falló la carga | `LoadError` | `src/components/` |
| Aviso o confirmación | `showDialog` | `src/components/Dialog.tsx` |
| Hoja corta que sube | `BottomSheet` | `src/features/confessions/presentation/components/` |
| Precio | `PriceTag` | `src/features/marketplace/presentation/components/` |
| Reportar contenido ajeno | `ReportLink` | `src/features/reports/presentation/components/` |

`ScreenHeader` ya deja el espacio de la parte de arriba del teléfono: no lo metas en un `SafeAreaView`. En una pestaña no lleva `onBack`; `left` es para un segundo botón.

En las pestañas, deja abajo `globalStyles.getBottomSafeArea(insets)` para que la barra no tape el contenido.

## Avisos

`showDialog(título, mensaje?, botones?)` se llama igual que `Alert.alert`, que ya no se usa.

```tsx
showDialog('¿Eliminar este evento?', 'Se borra para siempre.', [
  { text: 'Cancelar', style: 'cancel' },
  { text: 'Eliminar', style: 'destructive', onPress: remove },
]);
```

- **`Modal` y `KeyboardAvoidingView`** salen de `components/ui`, no de `react-native`: los originales fallan en Android (se ve la barra de pestañas bajo las hojas y el teclado tapa los campos).
- **Dentro de un `<Modal>` nuevo** pon `<DialogHost active={visible} />`. Sin él, el aviso queda escondido detrás. `BottomSheet` ya lo trae.
- **Los errores de un formulario** van junto a cada campo, no en una ventana.
- `ConfirmationModal`, `SuccessModal` y `ErrorModal` siguen en uso y tienen el mismo estilo. Para algo nuevo, empieza por `showDialog`.

## Escenas

| Escena | Código | Dónde se usa |
|---|---|---|
| Valle completo | `src/features/home/valley/ValleyHero.tsx` | Inicio |
| Franja del valle | `src/features/home/valley/ValleyBand.tsx` | Horario, Perfil, acceso, configuración inicial, Eliminar cuenta |
| Cartel | `src/features/events/presentation/posters/` | Eventos |
| Cartel de plan y cupos | `PlanHero.tsx`, `PlanSeats.tsx` | Planes |
| Edificio de noche | `ConfessionBuilding.tsx`, `NightFacade.tsx` | Confesiones |
| Puesto con toldo | `Awning.tsx` | Productos |
| Casa | `HouseCard.tsx`, `utils/house-art.ts` | Arriendos |
| Volante con tiras | `TearStrips.tsx` | Empleos |
| Boleto que se corta | `DiscountTicket.tsx` | Descuentos |
| Tienda con rótulo | `StoreFront.tsx` | Lugares |
| Ruta desde arriba | `RouteMap.tsx`, `utils/route-art.ts` | Viajes |
| Muro de carteles | `SponsorWall.tsx` | Destacados |

**`ValleyBand` es la forma más rápida de darle el estilo a una pantalla suelta.** Recibe qué parte del dibujo se ve y la hora del sol:

```tsx
<ValleyBand top={192} bottom={366} hour={hourOf(new Date())} />
```

El dibujo mide 340 de ancho y se ajusta solo a la pantalla. En procesos por pasos, `stepHour(paso, total)` avanza el sol con cada uno. Sobre el cielo, usa `inkAt(hora)` para el color del texto.

### Reglas para dibujar
- **El dibujo dice algo:** la hora, los cupos, el precio, la categoría. Si solo adorna, sobra.
- **El mismo id da siempre el mismo dibujo.** Se calcula con `seedFrom(id)` (`poster-art.ts`), sin azar.
- **La vista previa es la definitiva.** Al crear un evento, el id se elige antes de guardar para que el cartel no cambie.
- **Lo que dice el dibujo también está en texto.**
- **SVG por defecto.** Skia se usa solo en el valle y el colibrí, que se mueven todo el tiempo.

## Movimiento y vibración

- Anima solo lo que cuenta algo: el sol, el boleto que se corta, la ventana que se abre.
- Respeta "Reducir movimiento" con `useReducedMotion()`.
- Detén lo que no se ve. El colibrí se para al bajar la página o salir de Inicio.
- En `src/core/utils/haptics.ts`: `tick()` al pasar por opciones, `thud()` cuando algo se abre o se rompe.

## Textos

- Español de Ecuador, de "tú", sin mayúsculas en cada palabra. Precios en dólares.
- Los botones dicen lo que hacen: "Publicar un viaje", no "Aceptar".
- Los errores dicen qué pasó y qué hacer: "No se guardó el cambio. Revisa tu conexión e intenta de nuevo."
- Un error de conexión nunca debe leerse como "no hay nada": para eso está `LoadError`.
- No prometas lo que la app no hace. Si dice que avisa, tiene que avisar.
- Lo pagado siempre lleva "Destacado" o el nombre del patrocinador.

## Detalles que ya dieron problemas

- **Volver después de guardar:** usa `popTo` hacia el detalle, para que "atrás" no regrese al formulario ya enviado.
- **Abrir algo de otra pestaña:** pasa `returnTab` y usa `useReturnToTab`, para volver a donde estaba la persona.
- **Indicador de carga al deslizar:** en iOS se queda girando si la lista recarga mientras otra pantalla la tapa. En Mercado se resolvió con `refreshing={loading && isFocused}`.
- **Respuestas lentas:** al cambiar de sección, una respuesta vieja no debe pisar a la nueva. Mis viajes tiene un ejemplo (`latest`).
- **Nombres internos:** Beneficios es `posts`, Comunidad es `events`, Mercado es `marketplace` y Viajes es `rides`.

## Antes de darla por terminada

- [ ] Se llega a ella siempre, no solo en ciertos momentos.
- [ ] Tiene los estados cargando, vacío y error.
- [ ] Los botones de guardar muestran que están trabajando y avisan si falla.
- [ ] Un título largo, un precio vacío y una foto que falta se ven bien.
- [ ] No quedan `Alert.alert`, ni `Text` o `TextInput` de `react-native`.
- [ ] La viste en el simulador. Pasan `npx tsc --noEmit` y `npx jest` (`App.test.tsx` no arranca desde antes del rediseño).

## Pendiente de comprobar

El diseño solo se ha visto en el simulador de iOS. Falta Android, donde League Spartan todavía no carga y los títulos salen con la letra del sistema, y un iPhone real.
