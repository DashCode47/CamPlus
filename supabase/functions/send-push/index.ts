// @ts-nocheck
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { sendToTokens } from '../_shared/fcm.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const LINKS_DOMAIN = Deno.env.get('LINKS_DOMAIN') ?? 'camplus-links.vercel.app';
const MAX_PER_HOUR = 30;            // pushes one student can trigger per hour
const MODERATOR_COOLDOWN_MIN = 15;  // at most one "new report" alert per window

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info',
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const link = (kind: 'plan' | 'evento' | 'producto', id: string) => `https://${LINKS_DOMAIN}/${kind}/${id}`;

const tripWhen = (iso: string) =>
  new Date(iso).toLocaleString('es-EC', {
    timeZone: 'America/Guayaquil', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: false,
  });

interface Push { userIds: string[]; title: string; body: string; link?: string }

/**
 * Who may send what. The app never sends the text: it says what happened
 * ("I asked to join plan X") and this function checks it in the database and
 * writes the message. A student cannot push arbitrary text to anyone.
 */
async function buildPush(db: any, callerId: string, input: any): Promise<Push | string> {
  const type = String(input?.type ?? '');
  const name = async (id: string) => {
    const { data } = await db.from('profiles').select('full_name').eq('id', id).maybeSingle();
    return (data?.full_name as string | undefined)?.trim() || 'Alguien';
  };

  if (type.startsWith('plan_')) {
    const planId = String(input.planId ?? '');
    const { data: plan } = await db.from('plans').select('id, title, creator_id, status').eq('id', planId).maybeSingle();
    if (!plan) return 'plan not found';

    if (type === 'plan_joined' || type === 'plan_request') {
      const { data: row } = await db.from('plan_participants').select('status')
        .eq('plan_id', planId).eq('user_id', callerId).is('left_at', null).maybeSingle();
      const expected = type === 'plan_joined' ? 'APPROVED' : 'PENDING';
      if (!row || row.status !== expected || plan.creator_id === callerId) return 'not a participant';
      const who = await name(callerId);
      return type === 'plan_joined'
        ? { userIds: [plan.creator_id], title: `Nueva participación en "${plan.title}"`, body: `${who} se unió a tu plan`, link: link('plan', planId) }
        : { userIds: [plan.creator_id], title: `Nueva solicitud en "${plan.title}"`, body: `${who} quiere unirse a tu plan`, link: link('plan', planId) };
    }

    if (type === 'plan_cancelled') {
      if (plan.creator_id !== callerId) return 'only the organizer';
      if (plan.status !== 'CANCELLED') return 'not cancelled';
      const { data: rows } = await db.from('plan_participants').select('user_id')
        .eq('plan_id', planId).is('left_at', null).neq('user_id', callerId);
      return { userIds: (rows ?? []).map((r: any) => r.user_id), title: 'Plan cancelado', body: `El organizador canceló "${plan.title}"` };
    }

    if (type === 'plan_accepted' || type === 'plan_rejected' || type === 'plan_removed') {
      if (plan.creator_id !== callerId) return 'only the organizer';
      const userId = String(input.userId ?? '');
      const { data: rows } = await db.from('plan_participants').select('status, left_at')
        .eq('plan_id', planId).eq('user_id', userId).order('joined_at', { ascending: false }).limit(1);
      const row = rows?.[0];
      if (!row) return 'not a participant';
      if (type === 'plan_accepted') {
        if (row.status !== 'APPROVED' || row.left_at) return 'not approved';
        return { userIds: [userId], title: '¡Solicitud aceptada!', body: `Tu solicitud para unirte a "${plan.title}" fue aceptada`, link: link('plan', planId) };
      }
      if (!row.left_at) return 'still in the plan';
      return type === 'plan_rejected'
        ? { userIds: [userId], title: 'Solicitud rechazada', body: `Tu solicitud para unirte a "${plan.title}" fue rechazada` }
        : { userIds: [userId], title: 'Ya no estás en un plan', body: `El organizador te quitó de "${plan.title}"` };
    }
    return 'unknown type';
  }

  if (type.startsWith('trip_')) {
    const tripId = String(input.tripId ?? '');
    const { data: trip } = await db.from('trips').select('id, driver_id, origin, destination, status, departure_time, price').eq('id', tripId).maybeSingle();
    if (!trip) return 'trip not found';
    const route = `${trip.origin} a ${trip.destination}`;

    if (type === 'trip_request') {
      const { data: req } = await db.from('trip_requests').select('status')
        .eq('trip_id', tripId).eq('passenger_id', callerId).maybeSingle();
      if (!req) return 'no request';
      const who = await name(callerId);
      return { userIds: [trip.driver_id], title: 'Nueva solicitud de viaje', body: `${who} quiere unirse a tu viaje de ${route}` };
    }
    if (trip.driver_id !== callerId) return 'only the driver';
    if (type === 'trip_cancelled') {
      if (trip.status !== 'CANCELLED') return 'not cancelled';
      const { data: reqs } = await db.from('trip_requests').select('passenger_id')
        .eq('trip_id', tripId).in('status', ['ACCEPTED', 'PENDING']);
      return { userIds: (reqs ?? []).map((r: any) => r.passenger_id), title: 'Viaje cancelado', body: `El conductor canceló el viaje de ${route}` };
    }
    if (type === 'trip_updated') {
      // Says how the trip stands now, whatever changed. Only to those already going.
      if (trip.status === 'CANCELLED') return 'cancelled';
      if (new Date(trip.departure_time) <= new Date()) return 'already left';
      const { data: reqs } = await db.from('trip_requests').select('passenger_id')
        .eq('trip_id', tripId).eq('status', 'ACCEPTED');
      const price = Number(trip.price) > 0 ? `$${Number(trip.price).toFixed(2)}` : 'aporte voluntario';
      return {
        userIds: (reqs ?? []).map((r: any) => r.passenger_id),
        title: 'Cambió tu viaje',
        body: `${route}. Sale el ${tripWhen(trip.departure_time)}. Precio: ${price}.`,
      };
    }
    const userId = String(input.userId ?? '');
    if (type === 'trip_accepted') {
      const { data: req } = await db.from('trip_requests').select('status')
        .eq('trip_id', tripId).eq('passenger_id', userId).maybeSingle();
      if (req?.status !== 'ACCEPTED') return 'not accepted';
      return { userIds: [userId], title: '¡Solicitud aceptada!', body: `Tu solicitud para el viaje de ${route} fue aceptada` };
    }
    if (type === 'trip_rejected') {
      // The request row is deleted on reject; only check it is gone.
      const { data: req } = await db.from('trip_requests').select('status')
        .eq('trip_id', tripId).eq('passenger_id', userId).maybeSingle();
      if (req && req.status !== 'REJECTED') return 'request still open';
      return { userIds: [userId], title: 'Solicitud no aceptada', body: `Tu solicitud para el viaje de ${route} no fue aceptada` };
    }
    return 'unknown type';
  }

  if (type === 'confession_reported') {
    // The caller must have just reported something.
    const since = new Date(Date.now() - 5 * 60_000).toISOString();
    const { count } = await db.from('confession_reports').select('*', { count: 'exact', head: true })
      .eq('reporter_id', callerId).gte('created_at', since);
    if (!count) return 'no recent report';
    // One alert per window, whoever reports.
    const windowStart = new Date(Date.now() - MODERATOR_COOLDOWN_MIN * 60_000).toISOString();
    const { count: recent } = await db.from('push_log').select('*', { count: 'exact', head: true })
      .eq('type', 'confession_reported').gte('created_at', windowStart);
    if (recent) return { userIds: [], title: '', body: '' };
    const [{ data: mods }, { data: admins }] = await Promise.all([
      db.from('moderators').select('user_id'),
      db.from('admins').select('user_id'),
    ]);
    const ids = [...new Set([...(mods ?? []), ...(admins ?? [])].map((r: any) => r.user_id))]
      .filter(id => id !== callerId);
    const { count: pending } = await db.from('confessions').select('*', { count: 'exact', head: true })
      .gt('report_count', 0).is('review_action', null);
    return {
      userIds: ids,
      title: 'Confesiones por revisar',
      body: pending && pending > 1 ? `Hay ${pending} confesiones reportadas esperando revisión` : 'Hay una confesión reportada esperando revisión',
    };
  }

  return 'unknown type';
}

async function sendToUsers(db: any, push: Push) {
  if (push.userIds.length === 0) return { sent: 0 };
  const { data: tokenRows, error } = await db.from('user_push_tokens').select('token').in('user_id', push.userIds);
  if (error) throw new Error(`DB error: ${error.message}`);
  const tokens = (tokenRows ?? []).map((r: { token: string }) => r.token);
  if (!tokens.length) return { sent: 0, reason: 'no tokens' };
  return sendToTokens(tokens, {
    title: push.title,
    body: push.body,
    data: push.link ? { link: push.link } : undefined,
  });
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);

  try {
    const db = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const input = await req.json().catch(() => ({}));
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    if (!token) return json({ error: 'Not signed in' }, 401);

    // Server jobs (re-engagement, admin) call with the service role key and send their own text.
    if (token === SUPABASE_SERVICE_ROLE_KEY) {
      const userIds = Array.isArray(input.userIds) ? input.userIds : input.userId ? [input.userId] : [];
      if (!userIds.length || !input.title || !input.body) return json({ error: 'Missing required fields' }, 400);
      return json(await sendToUsers(db, { userIds, title: input.title, body: input.body, link: input.link }));
    }

    // Students: a valid session, not banned, under the hourly limit.
    const { data: { user }, error: authError } = await db.auth.getUser(token);
    if (authError || !user) return json({ error: 'Not signed in' }, 401);

    const { data: ban } = await db.from('user_bans').select('banned_until').eq('user_id', user.id).maybeSingle();
    if (ban && (!ban.banned_until || new Date(ban.banned_until) > new Date())) return json({ error: 'Banned' }, 403);

    const hourAgo = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await db.from('push_log').select('*', { count: 'exact', head: true })
      .eq('sender_id', user.id).gte('created_at', hourAgo);
    if ((count ?? 0) >= MAX_PER_HOUR) return json({ error: 'Too many notifications' }, 429);

    const push = await buildPush(db, user.id, input);
    if (typeof push === 'string') return json({ error: push }, 403);
    if (push.userIds.length === 0) return json({ sent: 0, reason: 'nothing to send' });

    await db.from('push_log').insert({ sender_id: user.id, type: String(input.type), target_ids: push.userIds });
    return json(await sendToUsers(db, push));
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
