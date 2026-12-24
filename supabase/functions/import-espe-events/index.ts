// @ts-nocheck
/**
 * Brings the events the ESPE publishes on its website. They enter without
 * approval: an administrator sees them in the panel (Eventos → Por aprobar).
 *
 * Each one is brought once. What was approved, edited or deleted in the panel
 * is never touched again (event_imports remembers it).
 *
 * Called daily by pg_cron (supabase-migration/import_espe_cron.sql) with the
 * CRON_SECRET header, or by hand with the service role key.
 * Send {"dryRun": true} to see what it would bring without saving it.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { readEvent, SOURCE, toText } from '../_shared/espe-events.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const CRON_SECRET = Deno.env.get('CRON_SECRET') ?? '';

const SITE = 'https://www.espe.edu.ec';
const LOOK_BACK_DAYS = 90;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

const get = async (url: string) => {
  const res = await fetch(url, { headers: { 'User-Agent': 'CamPlusBot/1.0' }, signal: AbortSignal.timeout(25_000) });
  if (!res.ok) {throw new Error(`${res.status} ${url}`);}
  return res;
};

serve(async req => {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const cronSecret = req.headers.get('x-cron-secret') ?? '';
  const fromCron = CRON_SECRET.length >= 32 && cronSecret === CRON_SECRET;
  if (!fromCron && token !== SUPABASE_SERVICE_ROLE_KEY) {return json({ error: 'Server only' }, 401);}

  const input = await req.json().catch(() => ({}));
  const dryRun = input?.dryRun === true;
  const db = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  const now = new Date();

  try {
    const after = new Date(now.getTime() - LOOK_BACK_DAYS * 86_400_000).toISOString().slice(0, 19);
    const posts = await (await get(
      `${SITE}/wp-json/wp/v2/uni_evento?per_page=40&after=${after}&_embed=wp:featuredmedia`,
    )).json();
    if (!Array.isArray(posts)) {throw new Error('La web de la ESPE no devolvió una lista');}

    const { data: known, error: knownError } = await db.from('event_imports').select('source_id').eq('source', SOURCE);
    if (knownError) {throw knownError;}
    const seen = new Set(known.map(k => k.source_id));

    // events.creado_por is required: imported events hang from the first administrator.
    const { data: admin, error: adminError } = await db.from('admins').select('user_id').order('created_at').limit(1).single();
    if (adminError) {throw adminError;}

    const brought: string[] = [];
    const skipped: Record<string, string> = {};
    for (const post of posts) {
      const title = toText(post.title.rendered);
      if (seen.has(String(post.id))) {skipped[title] = 'ya se trajo'; continue;}
      // Only pages of the university itself.
      if (!String(post.link).startsWith(`${SITE}/`)) {skipped[title] = 'enlace externo'; continue;}
      try {
        const result = readEvent(post, await (await get(post.link)).text(), now);
        if ('skip' in result) {skipped[title] = result.skip; continue;}
        if (!dryRun) {
          // Claimed first, so two runs at once never bring it twice.
          const key = { source: SOURCE, source_id: String(post.id) };
          const claim = await db.from('event_imports').insert({ ...key, title });
          if (claim.error) {throw claim.error;}
          const saved = await db.from('events')
            .insert({ ...result.event, precio: 0, creado_por: admin.user_id, is_acepted: false })
            .select('id').single();
          if (saved.error) {
            await db.from('event_imports').delete().match(key);
            throw saved.error;
          }
          await db.from('event_imports').update({ event_id: saved.data.id }).match(key);
        }
        brought.push(title);
      } catch (e) {
        skipped[title] = `error: ${e?.message ?? e}`;
      }
    }
    console.log(JSON.stringify({ dryRun, brought, skipped }));
    return json({ dryRun, brought, skipped });
  } catch (e) {
    console.error(e);
    return json({ error: e?.message ?? String(e) }, 502);
  }
});
