import { Event } from '../../events/domain/entities/event.entity';
import { Establishment } from '../../establishments/domain/entities/establishment.entity';
import { ClassSession } from '../../schedule/domain/entities/class-session.entity';
import { benefitsForYou, eventsForYou } from '../../onboarding/utils/personalize';
import {
  MAX_DIGESTS_PER_WEEK,
  NotificationPrefs,
  PlannedNotification,
  QUIET_END_HOUR,
  QUIET_START_HOUR,
} from '../domain/notification-prefs';

/**
 * Decides which "useful" notifications to send in the next 7 days.
 * Pure: same input, same plan, so it can be tested without a phone.
 *
 * Each one is only planned when it has something real to say (no events →
 * no "events this weekend"), and the total is capped at MAX_DIGESTS_PER_WEEK.
 */

export interface PlannerInput {
  now: Date;
  prefs: NotificationPrefs;
  interests: string[];
  events: Event[];
  establishments: Establishment[];
  classes: ClassSession[];
  /** Businesses already announced recently; they are not repeated. */
  recentBenefitIds: string[];
}

const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

/** Next `weekday` (0 = Sunday) at hour:minute, strictly after `now`. */
export const nextWeekdayAt = (now: Date, weekday: number, hour: number, minute = 0): Date => {
  const date = new Date(now);
  date.setHours(hour, minute, 0, 0);
  let diff = (weekday - now.getDay() + 7) % 7;
  if (diff === 0 && date.getTime() <= now.getTime()) {diff = 7;}
  date.setDate(date.getDate() + diff);
  return date;
};

const inQuietHours = (date: Date) => date.getHours() >= QUIET_START_HOUR || date.getHours() < QUIET_END_HOUR;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Thursday 18:00: events from Friday to Sunday of that weekend. */
const planWeekendEvents = ({ now, events, interests }: PlannerInput): PlannedNotification | null => {
  const at = nextWeekdayAt(now, 4, 18);
  const friday = new Date(at);
  friday.setDate(friday.getDate() + 1);
  friday.setHours(0, 0, 0, 0);
  const mondayStart = new Date(friday.getTime() + 3 * DAY_MS);

  const weekend = events.filter(e => {
    const start = new Date(e.startTime).getTime();
    return start >= friday.getTime() && start < mondayStart.getTime();
  });
  if (weekend.length === 0) {return null;}

  const top = eventsForYou(weekend, interests, 2, friday).map(({ event }) => event.title);
  return {
    id: 'digest-weekend-events',
    kind: 'weekend_events',
    title: weekend.length === 1 ? 'Un plan para este fin de semana' : `${plural(weekend.length, 'evento', 'eventos')} este fin de semana`,
    body: weekend.length > top.length ? `${top.join(', ')} y más. Mira cuál te late.` : `${top.join(' y ')}. Mira los detalles.`,
    timestamp: at.getTime(),
    route: 'events',
  };
};

/** Tuesday 12:30: one partner promotion picked for the student, not repeated. */
const planBenefit = ({ now, establishments, interests, recentBenefitIds }: PlannerInput): PlannedNotification | null => {
  const fresh = establishments.filter(e => e.isActive !== false && !recentBenefitIds.includes(e.id));
  const pick = benefitsForYou(fresh, interests, 1).find(item => item.promotion);
  if (!pick || !pick.promotion) {return null;}

  return {
    id: 'digest-benefit',
    kind: 'benefit',
    title: `Beneficio en ${pick.establishment.name}`,
    body: `${pick.promotion.title}. Solo para estudiantes con CamPlus.`,
    timestamp: nextWeekdayAt(now, 2, 12, 30).getTime(),
    route: 'establishments',
    establishmentId: pick.establishment.id,
  };
};

/** Sunday 19:00: how many classes this week and the first one on Monday. */
const planWeeklyPreview = ({ now, classes }: PlannerInput): PlannedNotification | null => {
  if (classes.length === 0) {return null;}
  const monday = [...classes].filter(c => c.dayOfWeek === 1).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const first = monday[0] ?? [...classes].sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime))[0];
  const firstDay = first.dayOfWeek === 1 ? 'Mañana' : `El ${DAY_NAMES[first.dayOfWeek % 7]}`;

  return {
    id: 'digest-weekly-preview',
    kind: 'weekly_preview',
    title: `Tu semana: ${plural(classes.length, 'clase', 'clases')}`,
    body: `${firstDay} empiezas con ${first.subject} a las ${first.startTime}.`,
    timestamp: nextWeekdayAt(now, 0, 19).getTime(),
    route: 'schedule',
  };
};

export const planDigests = (input: PlannerInput): PlannedNotification[] => {
  const { prefs, now } = input;
  const candidates = [
    prefs.weeklyPreview ? planWeeklyPreview(input) : null,
    prefs.weekendEvents ? planWeekendEvents(input) : null,
    prefs.benefits ? planBenefit(input) : null,
  ];
  const horizon = now.getTime() + 7 * DAY_MS;

  return candidates
    .filter((n): n is PlannedNotification => !!n)
    .filter(n => n.timestamp > now.getTime() && n.timestamp <= horizon && !inQuietHours(new Date(n.timestamp)))
    .sort((a, b) => a.timestamp - b.timestamp)
    .slice(0, MAX_DIGESTS_PER_WEEK);
};
