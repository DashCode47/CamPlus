import notifee, { AndroidImportance, RepeatFrequency, TriggerType } from '@notifee/react-native';
import { ClassSession } from '../domain/entities/class-session.entity';
import { toMinutes } from './schedule.utils';
import { loadNotificationPrefs } from '../../notifications/data/notification-storage';

const ID_PREFIX = 'class-';
const CHANNEL_ID = 'class-reminders';
export const REMINDER_MINUTES_BEFORE = 15;

/** Next occurrence (from now) of `day` at `minutesOfDay`, as a Date. */
const nextOccurrence = (isoDay: number, minutesOfDay: number, now = new Date()): Date => {
  const date = new Date(now);
  const todayIso = ((now.getDay() + 6) % 7) + 1;
  let diff = (isoDay - todayIso + 7) % 7;
  date.setHours(Math.floor(minutesOfDay / 60), minutesOfDay % 60, 0, 0);
  if (diff === 0 && date.getTime() <= now.getTime()) {diff = 7;}
  date.setDate(date.getDate() + diff);
  return date;
};

/**
 * Replaces every class reminder with one weekly reminder per class,
 * REMINDER_MINUTES_BEFORE minutes before it starts. Never throws: reminders
 * are a nice-to-have and must not break saving the schedule.
 *
 * `ask` shows the system permission prompt if it was never answered. Only pass it
 * when the student just did something that explains it (adding a class).
 */
export async function syncClassReminders(classes: ClassSession[], { ask = false } = {}): Promise<void> {
  try {
    const existing = await notifee.getTriggerNotificationIds();
    await Promise.all(existing.filter(id => id.startsWith(ID_PREFIX)).map(id => notifee.cancelTriggerNotification(id)));

    if (classes.length === 0) {return;}
    if (!(await loadNotificationPrefs()).classes) {return;} // turned off in Notificaciones

    const settings = ask ? await notifee.requestPermission() : await notifee.getNotificationSettings();
    if (settings.authorizationStatus < 1) {return;} // denied / not determined

    await notifee.createChannel({ id: CHANNEL_ID, name: 'Recordatorios de clases', importance: AndroidImportance.HIGH });

    for (const session of classes) {
      const reminderAt = Math.max(0, toMinutes(session.startTime) - REMINDER_MINUTES_BEFORE);
      const timestamp = nextOccurrence(session.dayOfWeek, reminderAt).getTime();
      const where = session.classroom ? ` · ${session.classroom}` : '';
      await notifee.createTriggerNotification(
        {
          id: `${ID_PREFIX}${session.id}`,
          title: `${session.subject} empieza en ${REMINDER_MINUTES_BEFORE} min`,
          body: `${session.startTime}–${session.endTime}${where}`,
          android: { channelId: CHANNEL_ID, pressAction: { id: 'default' } },
        },
        { type: TriggerType.TIMESTAMP, timestamp, repeatFrequency: RepeatFrequency.WEEKLY },
      );
    }
  } catch (error) {
    console.warn('[schedule] could not sync class reminders', error);
  }
}
