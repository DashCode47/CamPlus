import { ClassSession } from '../domain/entities/class-session.entity';
import { toMinutes } from './schedule.utils';

const contrastInk = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // White against it, or near-black against it: whichever reads better.
  return 1.05 / (light + 0.05) >= (light + 0.05) / 0.0545 ? '#FFFFFF' : '#04130C';
};

/** Text color for a class, whatever color the student picked. */
export const inkOn = (color: string): string => (/^#[0-9a-f]{6}$/i.test(color) ? contrastInk(color) : '#04130C');

/** A longer class is a taller plot, within what fits on a screen. */
export const plotHeight = (session: Pick<ClassSession, 'startTime' | 'endTime'>): number =>
  Math.min(212, Math.max(96, 40 + (toMinutes(session.endTime) - toMinutes(session.startTime)) * 0.8));

/** Shorter breaks are just walking to the next room. */
const MIN_FREE = 20;

/** "2 h", "1 h 30 min", "45 min". */
export const formatLength = (minutes: number): string => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? `${h} h` : '', m ? `${m} min` : ''].filter(Boolean).join(' ');
};

/** Free minutes before each class of a sorted day; 0 when it is the first or right after another. */
export const freeBefore = (day: ClassSession[]): number[] =>
  day.map((c, i) => {
    if (i === 0) {return 0;}
    const free = toMinutes(c.startTime) - Math.max(...day.slice(0, i).map(p => toMinutes(p.endTime)));
    return free >= MIN_FREE ? free : 0;
  });
