/**
 * Page for a shared CamPlus link (/plan/<id>, /evento/<id>, /producto/<id>).
 *
 * With the app installed, iOS and Android open the app and never load this.
 * Without it, the student sees what was shared and how to get CamPlus.
 * The <meta og:*> tags give WhatsApp its preview (title, date, photo).
 *
 * Env (Vercel → Settings → Environment Variables):
 *   SUPABASE_URL, SUPABASE_ANON_KEY   same values as the app's .env
 *   APP_STORE_URL, PLAY_STORE_URL     optional; until set, "Pronto en las tiendas"
 */

const KINDS = {
  plan: { label: 'Plan', path: 'plan', cta: 'Únete al plan en CamPlus', fallback: 'Un plan en CamPlus' },
  event: { label: 'Evento', path: 'evento', cta: 'Mira el evento en CamPlus', fallback: 'Un evento en CamPlus' },
  product: { label: 'Marketplace', path: 'producto', cta: 'Mira el anuncio en CamPlus', fallback: 'Un anuncio en CamPlus' },
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const escape = value =>
  String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const safeImage = url => (typeof url === 'string' && /^https:\/\/[^\s"'<>]+$/i.test(url) ? url : null);

async function fetchPreview(kind, id) {
  const base = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!base || !key) return null;
  try {
    const res = await fetch(`${base}/rest/v1/rpc/share_preview`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_kind: kind, p_id: id }),
    });
    if (!res.ok) return null;
    const rows = await res.json();
    return Array.isArray(rows) && rows[0] ? rows[0] : null;
  } catch {
    return null;
  }
}

function render({ kind, id, preview, host }) {
  const meta = KINDS[kind];
  const found = !!preview;
  const title = found ? preview.title : 'Esto ya no está disponible';
  const subtitle = found ? preview.subtitle : 'Puede que haya terminado o que lo hayan quitado. Hay más planes, eventos y anuncios en CamPlus.';
  const image = found ? safeImage(preview.image_url) : null;
  const pageUrl = `https://${host}/${meta.path}/${id}`;
  const appUrl = `camplus://${meta.path}/${id}`;
  const appStore = process.env.APP_STORE_URL;
  const playStore = process.env.PLAY_STORE_URL;
  const stores = appStore || playStore
    ? [
        appStore ? `<a class="store" href="${escape(appStore)}">App Store</a>` : '',
        playStore ? `<a class="store" href="${escape(playStore)}">Google Play</a>` : '',
      ].join('')
    : '<p class="soon">Pronto en App Store y Google Play.</p>';

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(found ? `${title} · CamPlus` : 'CamPlus')}</title>
<meta name="description" content="${escape(subtitle)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="CamPlus">
<meta property="og:title" content="${escape(found ? title : meta.fallback)}">
<meta property="og:description" content="${escape(found ? subtitle : 'Planes, eventos y beneficios para estudiantes.')}">
<meta property="og:url" content="${escape(pageUrl)}">
${image ? `<meta property="og:image" content="${escape(image)}">` : ''}
<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">
<meta name="robots" content="noindex">
<style>
  :root { --green: #105A39; --ink: #222; --muted: #6b6f6c; --accent: #F7B634; --bg: #F4F6F4; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--ink); }
  main { max-width: 440px; margin: 0 auto; padding: 32px 20px 48px; }
  .brand { font-weight: 800; letter-spacing: .14em; font-size: 13px; color: var(--green); margin-bottom: 20px; }
  .card { background: #fff; border-radius: 20px; overflow: hidden; box-shadow: 0 8px 28px rgba(16, 90, 57, .10); }
  .card img { display: block; width: 100%; aspect-ratio: 16 / 9; object-fit: cover; background: #e8ece9; }
  .body { padding: 20px; }
  .kind { display: inline-block; font-size: 12px; font-weight: 700; color: var(--green); background: #E5F1EB; border-radius: 999px; padding: 4px 10px; }
  h1 { font-size: 22px; line-height: 1.25; margin: 12px 0 6px; }
  .sub { color: var(--muted); margin: 0; line-height: 1.45; }
  .open { display: block; text-align: center; margin-top: 24px; background: var(--green); color: #fff; text-decoration: none; font-weight: 700; padding: 15px; border-radius: 14px; }
  .stores { display: flex; gap: 10px; margin-top: 12px; }
  .store { flex: 1; text-align: center; text-decoration: none; color: var(--ink); background: #fff; border: 1px solid #d9dfdb; border-radius: 14px; padding: 12px; font-weight: 600; }
  .soon { color: var(--muted); text-align: center; font-size: 14px; margin: 14px 0 0; }
  .note { color: var(--muted); font-size: 13px; text-align: center; margin-top: 28px; line-height: 1.5; }
</style>
</head>
<body>
<main>
  <div class="brand">CAMPLUS</div>
  <article class="card">
    ${image ? `<img src="${escape(image)}" alt="">` : ''}
    <div class="body">
      <span class="kind">${escape(meta.label)}</span>
      <h1>${escape(title)}</h1>
      <p class="sub">${escape(subtitle)}</p>
    </div>
  </article>
  <a class="open" href="${escape(appUrl)}">${escape(found ? meta.cta : 'Abrir CamPlus')}</a>
  <div class="stores">${stores}</div>
  <p class="note">CamPlus es la app de los estudiantes: planes, eventos, beneficios y marketplace cerca del campus.</p>
</main>
</body>
</html>`;
}

module.exports = async (req, res) => {
  const kind = String(req.query.kind || '');
  const id = String(req.query.id || '');
  if (!KINDS[kind] || !UUID.test(id)) {
    res.statusCode = 302;
    res.setHeader('Location', '/');
    return res.end();
  }
  const preview = await fetchPreview(kind, id.toLowerCase());
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'camplus-links.vercel.app';
  res.statusCode = preview ? 200 : 404;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  // WhatsApp caches previews; a short CDN cache keeps the page fast without going stale.
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
  res.end(render({ kind, id: id.toLowerCase(), preview, host }));
};
