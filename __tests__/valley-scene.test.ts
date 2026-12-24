import {
  SCENE_HEIGHT,
  SKY_BLEND,
  TEXT_LIMIT,
  classStops,
  colorAt,
  contrast,
  dayRange,
  hourAtX,
  inkAt,
  pointAt,
  skyBehindText,
  stepHour,
  stepStops,
  valleyCopy,
} from '../src/features/home/valley/valley-scene';
import { ClassSession } from '../src/features/schedule/domain/entities/class-session.entity';

const make = (id: string, startTime: string, endTime: string, dayOfWeek = 4): ClassSession =>
  ({ id, subject: `Materia ${id}`, dayOfWeek, startTime, endTime, classroom: 'B-203', teacher: null, color: '#000' } as ClassSession);
// 24 dic 2026 is a Thursday (4).
const at = (h: number, m = 0) => new Date(2026, 11, 24, h, m);
const ok = { hasLoaded: true, failed: false, loading: false };

test('text on the sky is readable at every hour', () => {
  // The text ends before the sky starts to blend.
  expect(TEXT_LIMIT / SCENE_HEIGHT).toBeLessThan(SKY_BLEND.from);
  for (let h = 0; h < 24; h += 0.1) {
    const c = contrast(inkAt(h), skyBehindText(h, 0));
    if (c < 4.5) {throw new Error(`${h.toFixed(1)}h: ${c.toFixed(2)}`);}
  }
});

test('colors hold outside the defined hours', () => {
  expect(colorAt('near', 2)).toBe('#131748');
  expect(colorAt('near', 23.9)).toBe('#0D0B28');
});

test('dragging and drawing agree on the hour', () => {
  for (const h of [6, 9, 12.25, 18]) {
    expect(hourAtX(pointAt(h, 6, 18.5).x, 6, 18.5)).toBeCloseTo(h, 5);
  }
});

test('evening classes stay on the path', () => {
  const late = [make('a', '07:00', '09:00'), make('b', '19:00', '21:00')];
  expect(dayRange(late)).toEqual({ start: 6, end: 21 });
  classStops(late).forEach(s => expect(s.y).toBeLessThan(338));
});

test('labels of classes that are close do not pile up', () => {
  const stops = classStops([make('a', '07:00', '07:30'), make('b', '07:30', '08:00'), make('c', '09:00', '10:00')]);
  expect(stops.map(s => !!s.label)).toEqual([true, false, true]);
});

test('says the most useful thing', () => {
  const day = [make('a', '09:00', '11:00'), make('b', '07:00', '09:00', 5)];
  expect(valleyCopy(day, at(8, 36), ok)).toMatchObject({ title: 'Materia a en 24 min', target: 9 });
  expect(valleyCopy(day, at(10, 30), ok).detail).toBe('Quedan 30 min, B-203');
  expect(valleyCopy(day, at(9, 20), ok).detail).toBe('Queda 1 h 40 min, B-203');
  expect(valleyCopy(day, at(12), ok)).toMatchObject({ detail: 'Mañana 7:00, Materia b, B-203', resting: true, action: 'plans' });
  expect(valleyCopy([], at(12), ok).actionLabel).toBe('Agregar mis clases');
  expect(valleyCopy([], at(12), { ...ok, failed: true }).action).toBe('retry');
});

test('each step of a form is a later stop on the path, always in daylight', () => {
  for (const total of [3, 4, 5]) {
    const stops = stepStops(total);
    expect(stops).toHaveLength(total);
    stops.forEach((s, i) => {
      expect(s.hour).toBe(stepHour(i, total));
      expect(s.hour).toBeGreaterThan(6);
      expect(s.hour).toBeLessThan(18.5);
      if (i) {expect(s.x).toBeGreaterThan(stops[i - 1].x);}
    });
  }
});
