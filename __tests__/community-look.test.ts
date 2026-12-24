import { valley } from '../src/config/colors';
import { LAMPS, brightness, windowCount, windowSlots } from '../src/features/confessions/utils/window-light';
import { PLAN_CATEGORIES } from '../src/features/events/presentation/utils/plan-format';
import { contrast } from '../src/features/home/valley/valley-scene';

test('each confession gets its own window', () => {
  for (let n = 0; n <= 40; n++) {
    const ids = Array.from({ length: n }, (_, i) => i);
    const lit = windowSlots(ids).filter(s => s !== null);
    expect(new Set(lit)).toEqual(new Set(ids.slice(0, windowCount(n))));
  }
});

test('more likes, more light', () => {
  expect(brightness(0)).toBeLessThan(brightness(3));
  expect(brightness(500)).toBe(1);
});

test('text is readable on every category and lamp', () => {
  Object.values(PLAN_CATEGORIES).forEach(c => expect(contrast(c.ink, c.color)).toBeGreaterThan(4.5));
  LAMPS.forEach(l => expect(contrast(valley.noche, l)).toBeGreaterThan(4.5));
});
