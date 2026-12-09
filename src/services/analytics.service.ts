import { supabase } from '../lib/supabase';
import { productAnalytics } from './product-analytics';

/**
 * Engagement tracking used to show businesses how many students saw and tapped their ads.
 * Events are batched and sent to the `engagement_events` table (see monetization_v1.sql).
 * Failures are swallowed: tracking must never break the app.
 */

export type EngagementEntity = 'BANNER' | 'ESTABLISHMENT' | 'PROMOTION' | 'PRODUCT' | 'JOB' | 'EVENT';
export type EngagementType = 'IMPRESSION' | 'CLICK' | 'CONTACT';

interface QueuedEvent {
  entity_type: EngagementEntity;
  entity_id: string;
  event_type: EngagementType;
}

const FLUSH_DELAY_MS = 5000;
const MAX_BATCH = 50;

let queue: QueuedEvent[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
// Avoid counting the same impression repeatedly within one app session.
const seenImpressions = new Set<string>();

const flush = async () => {
  flushTimer = null;
  if (queue.length === 0) return;
  const batch = queue.splice(0, MAX_BATCH);
  try {
    const { error } = await supabase.from('engagement_events').insert(batch);
    if (error && __DEV__) console.warn('[analytics] insert failed:', error.message);
  } catch (e: any) {
    if (__DEV__) console.warn('[analytics] insert error:', e?.message);
  }
  if (queue.length > 0) scheduleFlush();
};

const scheduleFlush = () => {
  if (!flushTimer) flushTimer = setTimeout(flush, FLUSH_DELAY_MS);
};

const enqueue = (event: QueuedEvent) => {
  if (!event.entity_id) return;
  queue.push(event);
  if (queue.length >= MAX_BATCH) {
    if (flushTimer) clearTimeout(flushTimer);
    flush();
  } else {
    scheduleFlush();
  }
};

export const analytics = {
  trackImpression(entityType: EngagementEntity, entityId: string) {
    const key = `${entityType}:${entityId}`;
    if (seenImpressions.has(key)) return;
    seenImpressions.add(key);
    enqueue({ entity_type: entityType, entity_id: entityId, event_type: 'IMPRESSION' });
  },
  trackImpressions(entityType: EngagementEntity, entityIds: string[]) {
    entityIds.forEach(id => analytics.trackImpression(entityType, id));
  },
  trackClick(entityType: EngagementEntity, entityId: string) {
    enqueue({ entity_type: entityType, entity_id: entityId, event_type: 'CLICK' });
    productAnalytics.track('content_open', { content_type: entityType.toLowerCase(), item_id: entityId });
  },
  trackContact(entityType: EngagementEntity, entityId: string) {
    enqueue({ entity_type: entityType, entity_id: entityId, event_type: 'CONTACT' });
    productAnalytics.track('content_contact', { content_type: entityType.toLowerCase(), item_id: entityId });
  },
  flush,
};
