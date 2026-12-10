// @ts-nocheck
/**
 * Weekly "come back" push for students who stopped opening CamPlus.
 *
 * Who: last opened the app 7–30 days ago (profiles.last_active_at), got no
 * re-engagement push in the last 7 days, not banned, with a push token.
 * What: only if there is something real to say ("3 eventos y 5 planes esta
 * semana"). Nothing new → nothing is sent.
 *
 * Called by pg_cron (see supabase-migration/reengage_cron.sql) with the
 * CRON_SECRET header, or by an admin with the service role key.
 * Send {"dryRun": true} to see who would get it.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { sendToTokens } from '../_shared/fcm.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const MAX_USERS_PER_RUN = 2000;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "3 eventos y 5 planes" / "1 evento" / "" */
export const describeWeek = (events: number, plans: number) =>
  [events ? plural(events, 'evento', 'eventos') : '', plans ? plural(plans, 'plan', 'planes') : '']
    .filter(Boolean).join(' y ');

// pg_cron sends this (stored in Vault). It can only trigger this function,
// unlike the service role key, which never leaves Supabase.
const CRON_SECRET = Deno.env.get('CRON_SECRET') ?? '';

serve(async req => {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const cronSecret = req.headers.get('x-cron-secret') ?? '';
  const fromCron = CRON_SECRET.length >= 32 && cronSecret === CRON_SECRET;
  if (!fromCron && token !== SUPABASE_SERVICE_ROLE_KEY) return json({ error: 'Server only' }, 401);

  const input = await req.json().catch(() => ({}));
  const dryRun = input?.dryRun === true;
  const db = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  const now = new Date();
  const days = (n: number) => new Date(now.getTime() + n * 86_400_000).toISOString();
  const today = now.toISOString().slice(0, 10);
  const inAWeek = days(7).slice(0, 10);

  // What is coming up this week (same for everyone).
  const [{ count: events }, { count: plans }] = await Promise.all([
    db.from('events').select('*', { count: 'exact', head: true })
      .eq('is_acepted', true).gte('fecha_inicio', now.toISOString()).lte('fecha_inicio', days(7)),
    db.from('plans').select('*', { count: 'exact', head: true })
      .eq('status', 'ACTIVE').gte('date', today).lte('date', inAWeek),
  ]);
  const week = describeWeek(events ?? 0, plans ?? 0);
  if (!week) return json({ sent: 0, reason: 'nothing new this week' });

  // Inactive students.
  const { data: users, error } = await db.from('profiles').select('id')
    .gte('last_active_at', days(-30)).lte('last_active_at', days(-7))
    .or(`last_reengaged_at.is.null,last_reengaged_at.lt.${days(-7)}`)
    .limit(MAX_USERS_PER_RUN);
  if (error) return json({ error: error.message }, 500);
  let ids: string[] = (users ?? []).map((u: any) => u.id);

  if (ids.length) {
    const { data: bans } = await db.from('user_bans').select('user_id, banned_until').in('user_id', ids);
    const banned = new Set((bans ?? [])
      .filter((b: any) => !b.banned_until || new Date(b.banned_until) > now)
      .map((b: any) => b.user_id));
    ids = ids.filter(id => !banned.has(id));
  }
  if (!ids.length) return json({ sent: 0, reason: 'no inactive students' });

  const { data: tokenRows } = await db.from('user_push_tokens').select('user_id, token').in('user_id', ids);
  const reached = [...new Set((tokenRows ?? []).map((r: any) => r.user_id))];
  const tokens = (tokenRows ?? []).map((r: any) => r.token);

  const message = {
    title: 'Esta semana en CamPlus',
    body: `Hay ${week} cerca del campus. Mira qué te perdiste.`,
    data: { route: 'events', kind: 'reengage' },
  };
  if (dryRun) return json({ dryRun: true, students: reached.length, tokens: tokens.length, message });

  const result = await sendToTokens(tokens, message);
  if (reached.length) {
    await db.from('profiles').update({ last_reengaged_at: now.toISOString() }).in('id', reached);
  }
  return json({ students: reached.length, ...result, message: message.body });
});
