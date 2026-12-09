/** What the student wants to be reminded about. Stored on the device. */
export interface NotificationPrefs {
  /** "Cálculo empieza en 15 min" (weekly, one per class). */
  classes: boolean;
  /** Thursday evening: events this weekend. */
  weekendEvents: boolean;
  /** Tuesday midday: a partner benefit picked for the student. */
  benefits: boolean;
  /** Sunday evening: how the week looks (only with a schedule). */
  weeklyPreview: boolean;
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  classes: true,
  weekendEvents: true,
  benefits: true,
  weeklyPreview: true,
};

export type DigestKind = 'weekend_events' | 'benefit' | 'weekly_preview';

/** Where a notification takes the student when tapped. */
// 'establishments' is kept only for benefit notices scheduled before 'benefits' existed.
export type NotificationRoute = 'events' | 'benefits' | 'establishments' | 'schedule';

export interface PlannedNotification {
  id: string;
  kind: DigestKind;
  title: string;
  body: string;
  /** When it fires (ms since epoch). */
  timestamp: number;
  route: NotificationRoute;
  /** For benefits: which business it was about, so it is not repeated. */
  establishmentId?: string;
}

/** Digests per rolling week. Class reminders are not counted: the student asked for them. */
export const MAX_DIGESTS_PER_WEEK = 3;
/** Never notify outside this window (local time). */
export const QUIET_START_HOUR = 21;
export const QUIET_END_HOUR = 9;
