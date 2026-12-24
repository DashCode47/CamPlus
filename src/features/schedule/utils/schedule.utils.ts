import { ClassSession, DayOfWeek } from '../domain/entities/class-session.entity';

export const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

/** JS Date#getDay() (0 = domingo) → ISO day (1 = lunes … 7 = domingo). */
export const isoDay = (date: Date): DayOfWeek => (((date.getDay() + 6) % 7) + 1) as DayOfWeek;

export const toMinutes = (hhmm: string): number => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

const nowMinutes = (date: Date) => date.getHours() * 60 + date.getMinutes();

export const sortByStart = (classes: ClassSession[]) =>
  [...classes].sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));

export const classesForDay = (classes: ClassSession[], day: DayOfWeek) =>
  sortByStart(classes.filter(c => c.dayOfWeek === day));

export type ClassStatus = 'done' | 'now' | 'upcoming';

export const classStatus = (session: ClassSession, now: Date): ClassStatus => {
  const minutes = nowMinutes(now);
  if (minutes >= toMinutes(session.endTime)) {return 'done';}
  if (minutes >= toMinutes(session.startTime)) {return 'now';}
  return 'upcoming';
};

export interface MyDaySummary {
  today: ClassSession[];
  current: ClassSession | null;
  next: ClassSession | null;
  /** Minutes until `next` starts (only when there is a next class today). */
  minutesToNext: number | null;
  remaining: number;
}

export const summarizeDay = (classes: ClassSession[], now: Date = new Date()): MyDaySummary => {
  const today = classesForDay(classes, isoDay(now));
  const current = today.find(c => classStatus(c, now) === 'now') ?? null;
  const next = today.find(c => classStatus(c, now) === 'upcoming') ?? null;
  return {
    today,
    current,
    next,
    minutesToNext: next ? toMinutes(next.startTime) - nowMinutes(now) : null,
    remaining: today.filter(c => classStatus(c, now) !== 'done').length,
  };
};

/** "en 5 min", "en 1 h 20 min". */
export const formatIn = (minutes: number): string => {
  if (minutes < 60) {return `en ${minutes} min`;}
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `en ${h} h ${m} min` : `en ${h} h`;
};

/** Two classes overlap on the same day. */
export const overlaps = (a: Pick<ClassSession, 'dayOfWeek' | 'startTime' | 'endTime'>, b: ClassSession) =>
  a.dayOfWeek === b.dayOfWeek &&
  toMinutes(a.startTime) < toMinutes(b.endTime) &&
  toMinutes(b.startTime) < toMinutes(a.endTime);

/** First class on a later day (looks up to a week ahead), for "Mañana · 07:00 Física". */
export const nextClassAfterToday = (
  classes: ClassSession[],
  now: Date = new Date(),
): { session: ClassSession; daysAhead: number } | null => {
  const today = isoDay(now);
  for (let offset = 1; offset <= 7; offset++) {
    const day = ((((today - 1) + offset) % 7) + 1) as DayOfWeek;
    const first = classesForDay(classes, day)[0];
    if (first) {return { session: first, daysAhead: offset };}
  }
  return null;
};

/** How far through the class we are, 0–1. */
export const classProgress = (session: ClassSession, now: Date = new Date()): number => {
  const start = toMinutes(session.startTime);
  const end = toMinutes(session.endTime);
  return Math.min(1, Math.max(0, (nowMinutes(now) - start) / (end - start)));
};

/** Minutes until the class ends. */
export const minutesLeft = (session: ClassSession, now: Date = new Date()): number =>
  Math.max(0, toMinutes(session.endTime) - nowMinutes(now));

const TITLES = /^(ing|dr|dra|lic|msc|mgs|phd|prof|arq|abg|econ|mg|sr|sra)\.?$/i;

/** "Ing. María Pérez" → "MP". Ignores academic titles. */
export const initials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(w => w && !TITLES.test(w))
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('');

/** Date of each ISO weekday (1–7) in the week that contains `now`. */
export const weekDate = (day: DayOfWeek, now: Date = new Date()): Date => {
  const d = new Date(now);
  d.setDate(now.getDate() + (day - isoDay(now)));
  return d;
};

/** Greeting line for Home: "Tienes 3 clases hoy", or null when there's no schedule. */
export const todayHeadline = (classes: ClassSession[], now: Date = new Date()): string | null => {
  if (!classes.length) {return null;}
  const { today, remaining } = summarizeDay(classes, now);
  if (!today.length) {return 'Hoy no tienes clases';}
  if (!remaining) {return 'Terminaste tus clases de hoy';}
  const plural = remaining === 1 ? 'clase' : 'clases';
  return remaining === today.length ? `Tienes ${remaining} ${plural} hoy` : `Te ${remaining === 1 ? 'queda' : 'quedan'} ${remaining} ${plural} hoy`;
};

/** End time that keeps the class as long as it was when its start moves (never past 23:55). */
export const endAfterMove = (oldStart: string, oldEnd: string, newStart: string): string => {
  const length = toMinutes(oldEnd) - toMinutes(oldStart);
  if (length <= 0) {return oldEnd;}
  const end = Math.min(toMinutes(newStart) + length, 23 * 60 + 55);
  return `${String(Math.floor(end / 60)).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}`;
};
