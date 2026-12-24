import { POSTER_PALETTES, paletteFor, posterPaths, seedFrom } from '../src/features/events/presentation/posters/poster-art';
import { contrast } from '../src/features/home/valley/valley-scene';

test('an event always gets the same poster', () => {
  expect(posterPaths('abc-123')).toEqual(posterPaths('abc-123'));
  expect(paletteFor('abc-123')).toBe(paletteFor('abc-123'));
});

test('different events get different posters', () => {
  const ids = Array.from({ length: 40 }, (_, i) => `event-${i}`);
  expect(new Set(ids.map(id => JSON.stringify(posterPaths(id)))).size).toBe(40);
  expect(new Set(ids.map(paletteFor)).size).toBe(POSTER_PALETTES.length);
  expect(seedFrom('')).toBeGreaterThan(0);
});

test('the title band is readable in every palette', () => {
  POSTER_PALETTES.forEach(p => expect(contrast(p.ink, p.background)).toBeGreaterThan(4.5));
});
