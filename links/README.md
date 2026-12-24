# CamPlus · sitio de enlaces

Sitio pequeño en Vercel para los enlaces compartidos de la app:
`https://<dominio>/plan/<id>`, `/evento/<id>` y `/producto/<id>`.

- **Con la app instalada**, iOS (Universal Links) y Android (App Links) abren la app directo y esta página no se carga.
- **Sin la app**, muestra lo compartido (título, fecha o precio, foto) y los botones de las tiendas. WhatsApp usa las etiquetas `og:` para la vista previa.
- La vista previa sale de la función `share_preview` de Supabase (migración `supabase-migration/launch_hardening_v1.sql`), que solo entrega datos que ya son públicos dentro de la app.

## Publicar

1. En Vercel: nuevo proyecto con **Root Directory = `links`** y sin framework. El nombre del proyecto define el dominio: `camplus-links` → `camplus-links.vercel.app`.
2. Variables de entorno: `SUPABASE_URL` y `SUPABASE_ANON_KEY` (las mismas del `.env` de la app). Opcionales: `APP_STORE_URL` y `PLAY_STORE_URL`.
3. `public/.well-known/apple-app-site-association` ya tiene el Team ID (`BM7CJ5U752`) y el bundle `com.camplus`.
4. En `public/.well-known/assetlinks.json`, agregar la huella SHA-256 de la firma de producción (Play Console → Integridad de la app). La que está es la del `debug.keystore`.

## Seguridad infantil

`/seguridad-infantil` son los estándares contra el abuso y la explotación sexual infantil que exige Google Play. Su URL va en Play Console → Contenido de la app → Estándares de seguridad infantil. Si cambian, hay que actualizar también la sección de los términos en `src/features/legal/legal-texts.ts`.

## Privacidad y términos

`/privacidad` y `/terminos` dicen lo mismo que la app. Se generan desde `src/features/legal/legal-texts.ts` con `node scripts/build-legal-pages.js` (no editarlas a mano); una prueba avisa si quedan distintas. El enlace de `/privacidad` va en App Store Connect y en Play Console.

## Si cambia el dominio

Hay que cambiarlo en cuatro lugares y volver a compilar la app:

| Dónde | Qué |
|---|---|
| `.env` de la app | `LINKS_DOMAIN=<dominio>` |
| `ios/especonnectFront/especonnectFront.entitlements` | `applinks:<dominio>` |
| `android/app/src/main/AndroidManifest.xml` | `android:host` de los tres `<data>` |
| Secretos de Supabase | `LINKS_DOMAIN` (para los enlaces de las notificaciones push) |
