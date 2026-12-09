import notifee, { AndroidImportance, AuthorizationStatus, TriggerType } from '@notifee/react-native';
import { EventRepositoryImpl } from '../../events/data/repositories/event.repository.impl';
import { EstablishmentRepositoryImpl } from '../../establishments/data/repositories/establishment.repository.impl';
import { useScheduleStore } from '../../schedule/presentation/store/schedule.store';
import { planDigests } from '../utils/digest-planner';
import { loadNotificationPrefs, logScheduledBenefit, recentlyNotifiedBenefits } from '../data/notification-storage';
import { PlannedNotification } from '../domain/notification-prefs';

export interface DigestUser {
  id: string;
  interests?: string[];
}

/**
 * "Notificaciones con propósito": local notifications planned on the phone
 * each time the app opens (no server needed). Only the next 7 days are
 * planned, so content is never older than the last visit.
 */

const ID_PREFIX = 'digest-';
const CHANNEL_ID = 'campus-digest';

const eventRepository = new EventRepositoryImpl();
const establishmentRepository = new EstablishmentRepositoryImpl();

let lastPlan: PlannedNotification[] = [];
let syncing: Promise<PlannedNotification[]> | null = null;

/** What is scheduled right now (for the settings screen). */
export const getUpcomingDigests = () => lastPlan;

export const cancelDigestNotifications = async () => {
  try {
    const ids = await notifee.getTriggerNotificationIds();
    await Promise.all(ids.filter(id => id.startsWith(ID_PREFIX)).map(id => notifee.cancelTriggerNotification(id)));
  } catch {
    // nothing scheduled / module unavailable
  }
  lastPlan = [];
};

const doSync = async (user: DigestUser | null): Promise<PlannedNotification[]> => {
  await cancelDigestNotifications();
  if (!user) {return [];}

  // Never ask for permission here: that happens in onboarding, with context.
  const settings = await notifee.getNotificationSettings();
  if (settings.authorizationStatus < AuthorizationStatus.AUTHORIZED) {return [];}

  const [prefs, recentBenefitIds, eventsResult, establishmentsResult] = await Promise.all([
    loadNotificationPrefs(),
    recentlyNotifiedBenefits(),
    eventRepository.getEvents(),
    // Only businesses with an active promotion matter here (the default page is the 10 newest).
    establishmentRepository.getEstablishments({ limit: 100, hasActivePromotions: true }),
  ]);

  const plan = planDigests({
    now: new Date(),
    prefs,
    interests: user.interests ?? [],
    events: eventsResult.fold(() => [], events => events),
    establishments: establishmentsResult.fold(() => [], data => data.establishments),
    classes: useScheduleStore.getState().classes,
    recentBenefitIds,
  });

  await notifee.createChannel({ id: CHANNEL_ID, name: 'Novedades del campus', importance: AndroidImportance.DEFAULT });
  for (const item of plan) {
    await notifee.createTriggerNotification(
      {
        id: item.id,
        title: item.title,
        body: item.body,
        data: { route: item.route, kind: item.kind },
        android: { channelId: CHANNEL_ID, pressAction: { id: 'default' } },
      },
      { type: TriggerType.TIMESTAMP, timestamp: item.timestamp },
    );
  }

  const benefit = plan.find(p => p.kind === 'benefit');
  await logScheduledBenefit(benefit?.establishmentId, benefit?.timestamp ?? 0);

  lastPlan = plan;
  return plan;
};

/** Re-plans the week. Safe to call often; concurrent calls share one run. Never throws. */
export const syncDigestNotifications = (user: DigestUser | null): Promise<PlannedNotification[]> => {
  if (!syncing) {
    syncing = doSync(user)
      .catch(error => {
        if (__DEV__) {console.warn('[notifications] could not plan digests', error?.message);}
        return [];
      })
      .finally(() => {
        syncing = null;
      });
  }
  return syncing;
};
