// @ts-nocheck
/**
 * Brings the internships and part-time jobs listed on Multitrabajos: name and
 * link, nothing else.
 * They enter turned off; an administrator approves them in the panel
 * (Empleos → Por aprobar) and "Postular" opens the original ad.
 *
 * It reads two public lists once a day and never opens the ads, which that site
 * protects from robots. An offer that leaves the list is turned off here too.
 *
 * Run by hand from the administrator's Mac: scripts/actualizar-pasantias.command
 * reads both lists there and sends them here with the INTERNSHIPS_KEY header.
 * The daily job (supabase-migration/import_internships_cron.sql) is NOT SCHEDULED:
 * Multitrabajos answers Supabase's servers with a Cloudflare challenge (403).
 * Don't work around the block; ask them for access.
 *
 * Send {"dryRun": true} to see what it would do without saving it.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { ADS, COMPANIES, isForStudents, isNearby, readAds, readCompanies, readOffer, SOURCE, SOURCE_NAME } from '../_shared/multitrabajos.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const CRON_SECRET = Deno.env.get('CRON_SECRET') ?? '';
/** Only opens this function, so a lost Mac doesn't expose anything else. */
const INTERNSHIPS_KEY = Deno.env.get('INTERNSHIPS_KEY') ?? '';

/** So the first days don't bury whoever reviews them; the rest come the next day. */
const MAX_PER_RUN = 30;
/** A shorter list is a broken one: don't close offers because of it. */
const MIN_ADS = 2000;
/** An offer missing from the list is closed once it was last seen this long ago. */
const GONE_AFTER_HOURS = 36;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

const get = async (url: string) => {
  const res = await fetch(url, { headers: { 'User-Agent': 'CamPlusBot/1.0' }, signal: AbortSignal.timeout(25_000) });
  if (!res.ok) {throw new Error(`${res.status} ${url}`);}
  return res.text();
};
const ok = ({ data, error }) => {
  if (error) {throw new Error(error.message);}
  return data;
};

serve(async req => {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const cronSecret = req.headers.get('x-cron-secret') ?? '';
  const fromCron = CRON_SECRET.length >= 32 && cronSecret === CRON_SECRET;
  const fromMac = INTERNSHIPS_KEY.length >= 32 && req.headers.get('x-internships-key') === INTERNSHIPS_KEY;
  if (!fromCron && !fromMac && token !== SUPABASE_SERVICE_ROLE_KEY) {return json({ error: 'Server only' }, 401);}

  const input = await req.json().catch(() => ({}));
  const dryRun = input?.dryRun === true;
  const db = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  try {
    const [sitemap, companyList] = typeof input?.sitemap === 'string'
      ? [input.sitemap, String(input.companyList ?? '')]
      : await Promise.all([get(ADS), get(COMPANIES).catch(() => '')]);
    const ads = readAds(sitemap);
    if (ads.length < MIN_ADS || !sitemap.includes('</urlset>')) {throw new Error(`Lista incompleta: ${ads.length} avisos`);}
    const companies = readCompanies(companyList);

    const offers = ads.filter(isForStudents);
    // The ones still listed that were brought before.
    const alive: string[] = [];
    for (let i = 0; i < offers.length; i += 200) {
      const ids = offers.slice(i, i + 200).map(ad => ad.id);
      const known = ok(await db.from('job_imports').select('source_id').eq('source', SOURCE).in('source_id', ids));
      alive.push(...known.map(k => k.source_id));
    }
    const seen = new Set(alive);

    const fresh = offers
      .filter(ad => !seen.has(ad.id))
      // The ones that name Quito or the valley first, then the newest.
      .sort((a, b) => Number(isNearby(b)) - Number(isNearby(a)) || Number(b.id) - Number(a.id));
    const batch = fresh.slice(0, MAX_PER_RUN).map(ad => ({ ad, ...readOffer(ad, companies) }));
    if (dryRun) {
      return json({
        dryRun, ads: ads.length, waiting: fresh.length,
        brought: batch.map(({ title, type, company, location }) => [type === 'PART_TIME' ? 'Medio tiempo' : 'Pasantía', title, company, location].filter(Boolean).join(' | ')),
      });
    }

    const errors: string[] = [];
    let brought = 0;
    for (const { ad, title, type, company, location } of batch) {
      const key = { source: SOURCE, source_id: ad.id };
      try {
        // Claimed first, so two runs at once never bring it twice.
        ok(await db.from('job_imports').insert({ ...key, title }));
        const saved = await db.from('job_postings').insert({
          title, company, location,
          description: 'Aviso publicado en Multitrabajos. Toca Postular para ver ahí los requisitos, el horario y el pago.',
          job_type: type,
          apply_url: ad.url,
          source_name: SOURCE_NAME,
          source_url: ad.url,
          is_active: false,
          needs_review: true,
          expires_at: null,
        }).select('id').single();
        if (saved.error) {
          await db.from('job_imports').delete().match(key);
          throw new Error(saved.error.message);
        }
        ok(await db.from('job_imports').update({ job_id: saved.data.id }).match(key));
        brought++;
      } catch (e) {
        errors.push(`${title}: ${e?.message ?? e}`);
      }
    }

    // Offers still listed are alive; the ones that have been gone for a while, closed.
    const now = Date.now();
    for (let i = 0; i < alive.length; i += 200) {
      ok(await db.from('job_imports').update({ last_seen_at: new Date(now).toISOString() })
        .eq('source', SOURCE).in('source_id', alive.slice(i, i + 200)));
    }
    const gone = ok(await db.from('job_imports').select('job_id').eq('source', SOURCE).not('job_id', 'is', null)
      .lt('last_seen_at', new Date(now - GONE_AFTER_HOURS * 3_600_000).toISOString()).limit(200));
    let closed = 0;
    if (gone.length) {
      const ids = gone.map(g => g.job_id);
      closed = ok(await db.from('job_postings').update({ is_active: false, needs_review: false })
        .in('id', ids).or('is_active.is.true,needs_review.is.true').select('id')).length;
    }

    const report = { ads: ads.length, brought, waiting: fresh.length - brought, closed, errors };
    console.log(JSON.stringify(report));
    return json(report);
  } catch (e) {
    console.error(e);
    return json({ error: e?.message ?? String(e) }, 502);
  }
});
