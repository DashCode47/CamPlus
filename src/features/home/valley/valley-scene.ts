import { ClassSession, DAY_LABELS } from '../../schedule/domain/entities/class-session.entity';
import {
  formatIn,
  minutesLeft,
  nextClassAfterToday,
  summarizeDay,
  toMinutes,
} from '../../schedule/utils/schedule.utils';

/** The scene is drawn on a 340-wide grid and scaled to the screen. */
export const SCENE_WIDTH = 340;
export const SCENE_HEIGHT = 500;
/** Highest point the text may reach before it would touch the sun's path. */
export const TEXT_LIMIT = 172;

const CENTER_X = 170;
const HORIZON_Y = 338;
const RADIUS_X = 138;
const RADIUS_Y = 128;

export const DAY_START = 6;
export const SUNSET = 18.5;

/** Hours at which the colors below apply; between them they blend. */
export const HOURS = [5, 6.3, 8, 13, 16.5, 18.2, 19.5, 23];
export const PALETTE = {
  skyTop: ['#1B1950', '#5A5CC4', '#6CC3F5', '#4DB6F2', '#6BBCF0', '#40358C', '#17153B', '#0B0A26'],
  skyLow: ['#6A4A9C', '#FF9F8A', '#D8F1FF', '#BFE9FF', '#FFE6A8', '#FF7A45', '#5B3A86', '#2A2566'],
  snow: ['#B9B4E6', '#FFE3DC', '#FFFFFF', '#FFFFFF', '#FFF6DE', '#FFD0B0', '#A79BE0', '#8F8BD0'],
  far: ['#3B3480', '#8E6BB8', '#7FB2D9', '#6FA9D6', '#8FA5C9', '#8C4A8E', '#3A2F78', '#26225A'],
  middle: ['#28246A', '#4F5F9E', '#2F9A78', '#22936A', '#3B8F62', '#6A3472', '#2A2462', '#1D1A4A'],
  hill: ['#1D1D59', '#33507A', '#1E7357', '#176F4F', '#276F48', '#4B2962', '#1E1A4B', '#151339'],
  near: ['#131748', '#173F55', '#0B4A33', '#0B4A33', '#12502F', '#2B1D52', '#121033', '#0D0B28'],
  field: ['#1E2A5C', '#2B6A66', '#5DBB63', '#7ACB52', '#D9B93A', '#B5432F', '#241F55', '#191642'],
};

const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const toHex = (c: number[]) => `#${c.map(x => Math.round(x).toString(16).padStart(2, '0')).join('')}`;
const mix = (a: string, b: string, t: number) => {
  const to = rgb(b);
  return toHex(rgb(a).map((x, i) => x + (to[i] - x) * t));
};

/** Color of one part of the scene at an hour (0–24). */
export const colorAt = (part: keyof typeof PALETTE, hour: number): string => {
  const colors = PALETTE[part];
  if (hour <= HOURS[0]) {return colors[0];}
  const next = HOURS.findIndex(h => h >= hour);
  if (next < 0) {return colors[colors.length - 1];}
  return mix(colors[next - 1], colors[next], (hour - HOURS[next - 1]) / (HOURS[next] - HOURS[next - 1]));
};

const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex).map(v => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** The sky is even behind the text and blends below it, so the text stays readable at dawn and dusk. */
export const SKY_BLEND = { from: 0.38, to: 0.8 };
/** Sky color behind the text; `depth` goes from 0 (where the blend starts) to 1 (where it ends). */
export const skyBehindText = (hour: number, depth: number) =>
  mix(colorAt('skyTop', hour), colorAt('skyLow', hour), depth);

export const INK_DARK = '#020604';
export const INK_LIGHT = '#FFFFFF';
/** Dark or white text, whichever reads better on the sky at that hour. */
export const inkAt = (hour: number) => {
  const sky = skyBehindText(hour, 0);
  return contrast(INK_DARK, sky) >= contrast(INK_LIGHT, sky) ? INK_DARK : INK_LIGHT;
};

export const hourOf = (date: Date) => date.getHours() + date.getMinutes() / 60;
const startHour = (c: ClassSession) => toMinutes(c.startTime) / 60;

/** The path covers the daylight and stretches for early or evening classes. */
export const dayRange = (today: ClassSession[]) => ({
  start: Math.min(DAY_START, ...today.map(c => startHour(c) - 0.25)),
  end: Math.max(SUNSET, ...today.map(c => toMinutes(c.endTime) / 60)),
});

/** Where the sun is at an hour. Outside the range it keeps sinking behind the mountains. */
export const pointAt = (hour: number, start: number, end: number) => {
  'worklet';
  const angle = Math.PI * (1 - (hour - start) / (end - start));
  return { x: CENTER_X + RADIUS_X * Math.cos(angle), y: HORIZON_Y - RADIUS_Y * Math.sin(angle) };
};

/** The hour under the finger, for dragging the sun. */
export const hourAtX = (x: number, start: number, end: number) => {
  'worklet';
  const cos = Math.min(1, Math.max(-1, (x - CENTER_X) / RADIUS_X));
  return start + (1 - Math.acos(cos) / Math.PI) * (end - start);
};

export const pathFor = (start: number, end: number) => {
  let d = '';
  for (let i = 0; i <= 60; i++) {
    const p = pointAt(start + ((end - start) * i) / 60, start, end);
    d += `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }
  return d;
};

export interface ClassStop {
  id: string;
  time: string;
  hour: number;
  x: number;
  y: number;
  /** Null when it would collide with the previous label. */
  label: { x: number; y: number } | null;
}

/** One stop per class on the sun's path, with its time placed inside the curve. */
export const classStops = (today: ClassSession[]): ClassStop[] => {
  const { start, end } = dayRange(today);
  let lastLabel = -Infinity;
  return today.map(c => {
    const hour = startHour(c);
    const { x, y } = pointAt(hour, start, end);
    const fits = hour - lastLabel >= (end - start) / 13;
    if (fits) {lastLabel = hour;}
    return {
      id: c.id,
      time: c.startTime.replace(/^0/, ''),
      hour,
      x,
      y,
      label: fits
        ? { x: x + ((CENTER_X - x) / RADIUS_X) * 40, y: y + ((HORIZON_Y - y) / RADIUS_Y) * 25 }
        : null,
    };
  });
};

/** The hour that stands for a step of a form or a setup: from morning to late afternoon. */
export const stepHour = (step: number, total: number) => (total > 1 ? 7.5 + (step * 9) / (total - 1) : 12);

/** The steps of a form as stops on the sun's path. */
export const stepStops = (total: number): ClassStop[] =>
  Array.from({ length: total }, (_, i) => {
    const hour = stepHour(i, total);
    return { id: String(i), time: '', hour, ...pointAt(hour, DAY_START, SUNSET), label: null };
  });

export type ValleyAction = 'schedule' | 'plans' | 'retry';
export interface ValleyCopy {
  title: string;
  detail: string | null;
  action: ValleyAction;
  actionLabel: string;
  /** Nothing left today: the hummingbird rests. */
  resting: boolean;
  /** Start hour of the class the hummingbird looks at. */
  target: number | null;
}

const room = (c: ClassSession) => (c.classroom ? `, ${c.classroom}` : '');
/** "Quedan 25 min", "Queda 1 h 40 min". */
const formatLeft = (minutes: number) =>
  `${minutes === 1 || (minutes >= 60 && minutes < 120) ? 'Queda' : 'Quedan'} ${formatIn(minutes).replace('en ', '')}`;
const clock = (time: string) => time.replace(/^0/, '');

/** What the valley says: always the most useful thing about the student's day. */
export const valleyCopy = (
  classes: ClassSession[],
  now: Date,
  state: { hasLoaded: boolean; failed: boolean; loading: boolean },
): ValleyCopy => {
  const base = { action: 'schedule' as ValleyAction, actionLabel: 'Ver mi horario', resting: false, target: null };
  if (!state.hasLoaded && !state.failed) {
    return { ...base, title: 'Preparando tu día', detail: null };
  }
  if (state.failed && classes.length === 0) {
    return {
      ...base,
      title: 'No pudimos cargar tu horario',
      detail: 'Revisa tu conexión e intenta de nuevo.',
      action: 'retry',
      actionLabel: state.loading ? 'Cargando…' : 'Reintentar',
    };
  }
  if (classes.length === 0) {
    return {
      ...base,
      title: 'Pon tus clases en el camino del sol',
      detail: 'Te avisamos 15 minutos antes de cada una.',
      actionLabel: 'Agregar mis clases',
    };
  }
  const day = summarizeDay(classes, now);
  if (day.current) {
    const c = day.current;
    return {
      ...base,
      title: c.subject,
      detail: `${formatLeft(minutesLeft(c, now))}${room(c)}`,
      target: startHour(c),
    };
  }
  if (day.next) {
    const c = day.next;
    return {
      ...base,
      title: `${c.subject} ${formatIn(day.minutesToNext ?? 0)}`,
      detail: `${clock(c.startTime)} a ${clock(c.endTime)}${room(c)}`,
      target: startHour(c),
    };
  }
  const upcoming = nextClassAfterToday(classes, now);
  const weekday = upcoming && DAY_LABELS[upcoming.session.dayOfWeek];
  const when = upcoming &&
    (upcoming.daysAhead === 1 ? 'Mañana' : upcoming.daysAhead === 7 ? `El próximo ${weekday?.toLowerCase()}` : weekday);
  return {
    ...base,
    title: day.today.length ? 'Terminaste por hoy' : 'Hoy el día es tuyo',
    detail: upcoming
      ? `${when} ${clock(upcoming.session.startTime)}, ${upcoming.session.subject}${room(upcoming.session)}`
      : null,
    action: 'plans',
    actionLabel: 'Ver planes para hoy',
    resting: true,
  };
};
