import { contrast } from '../src/features/home/valley/valley-scene';
import { BENEFIT_FILTERS, PROMOTION_LOOKS, offerOf, signFor, toBlocks } from '../src/features/establishments/utils/benefit-look';
import { Establishment, PromotionCategory } from '../src/features/establishments/domain/entities/establishment.entity';
import { roadFor, roadPath, roadStops, signRoad, upperRoad } from '../src/features/trips/utils/route-art';
import { formatDay, formatTripPrice, nextHalfHour, ratingState, shiftDay, shiftTime } from '../src/features/trips/utils/trip-format';

test('the offer goes big and the title is not repeated', () => {
  expect(offerOf({ title: '50% off', discount: 50 })).toEqual({ big: '50%', title: null });
  expect(offerOf({ title: '20% de descuento', discount: 20 })).toEqual({ big: '20%', title: null });
  expect(offerOf({ title: '20% en copias', discount: 20 })).toEqual({ big: '20%', title: '20% en copias' });
  expect(offerOf({ title: '2 x 1 en alitas', discount: 0 })).toEqual({ big: '2x1', title: '2 x 1 en alitas' });
  expect(offerOf({ title: '¡Feliz cumpleaños!', discount: 0 })).toEqual({ big: null, title: '¡Feliz cumpleaños!' });
  expect(offerOf({ title: '' })).toEqual({ big: null, title: 'Promoción especial' });
});

test('every promotion category has a filter', () => {
  const covered = BENEFIT_FILTERS.flatMap(f => f.categories ?? []);
  expect(covered.sort()).toEqual(Object.values(PromotionCategory).sort());
});

test('text is readable on every stub, chip and sign', () => {
  const signs = Array.from({ length: 40 }, (_, i) => signFor(`shop-${i}`));
  [...Object.values(PROMOTION_LOOKS), ...BENEFIT_FILTERS, ...signs].forEach(l =>
    expect(contrast(l.ink, l.color)).toBeGreaterThan(4.5));
});

test('the street keeps every shop, featured ones alone', () => {
  const shop = (id: string, isFeatured = false) => ({ id, isFeatured }) as Establishment;
  const ids = toBlocks([shop('a', true), shop('b'), shop('c'), shop('d')]).map(b => b.map(e => e.id));
  expect(ids).toEqual([['a'], ['b', 'c'], ['d']]);
});

test('roads stay on the map and are always the same for a trip', () => {
  for (let i = 0; i < 40; i++) {
    const road = roadFor(`trip-${i}`, 350, 96);
    expect(roadPath(road)).toBe(roadPath(roadFor(`trip-${i}`, 350, 96)));
    roadStops(road).forEach(s => {
      expect(s.x).toBeGreaterThan(9);
      expect(s.x).toBeLessThan(341);
      expect(s.y).toBeGreaterThan(9);
      expect(s.y).toBeLessThan(87);
    });
  }
});

test('the car never spins: its direction changes little by little', () => {
  const roads = [signRoad(402, 232), upperRoad(402), ...Array.from({ length: 20 }, (_, i) => roadFor(`t${i}`, 402, 300))];
  roads.forEach(road => {
    const stops = roadStops(road);
    stops.slice(1).forEach((s, i) => expect(Math.abs(s.angle - stops[i].angle)).toBeLessThan(45));
  });
});

test('trip day and time steps', () => {
  const now = new Date(2026, 11, 24, 10, 10);
  expect(nextHalfHour(now)).toEqual(new Date(2026, 11, 24, 10, 30));
  expect(nextHalfHour(new Date(2026, 11, 24, 23, 40))).toEqual(new Date(2026, 11, 25, 0, 0));
  expect(shiftDay(now, { days: -1 }, now)).toEqual(now);
  expect(shiftDay(now, { days: 1 }, now).getDate()).toBe(25);
  expect(shiftDay(new Date(2027, 0, 31, 8), { months: 1 }, now)).toEqual(new Date(2027, 1, 28, 8));
  expect(shiftTime(now, { hours: -11 }).getHours()).toBe(23);
  expect(shiftTime(now, { hours: -11 }).getDate()).toBe(24);
  expect(shiftTime(new Date(2026, 11, 24, 10, 58), { minutes: 5 })).toEqual(new Date(2026, 11, 24, 10, 0));
  expect(shiftTime(new Date(2026, 11, 24, 10, 12), { minutes: -5 }).getMinutes()).toBe(10);
  expect(shiftTime(new Date(2026, 11, 24, 10, 0), { minutes: -5 }).getMinutes()).toBe(55);
});

test('trip labels', () => {
  const now = new Date(2026, 11, 24, 10);
  expect(formatDay(new Date(2026, 11, 24, 23), now)).toBe('Hoy');
  expect(formatDay(new Date(2026, 11, 25, 1), now)).toBe('Mañana');
  expect(formatDay(new Date(2027, 0, 8, 7), now)).toContain('2027');
  expect(formatTripPrice(1.5)).toBe('$1.50');
  expect(formatTripPrice(null)).toBe('Aporte voluntario');
});

test('only who went rates the driver, once and after leaving', () => {
  const now = new Date('2026-12-24T12:00:00Z');
  const trip = (extra: object) => ({
    status: 'ACTIVE', departureTime: '2026-12-24T11:00:00Z',
    requests: [{ passengerId: 'me', status: 'ACCEPTED' }], ...extra,
  }) as any;
  expect(ratingState(trip({}), 'me', now)).toBe('open');
  expect(ratingState(trip({ ratedByMe: true }), 'me', now)).toBe('done');
  expect(ratingState(trip({ ratings: [{ raterId: 'me' }] }), 'me', now)).toBe('done');
  expect(ratingState(trip({ ratings: [{ raterId: 'other' }] }), 'me', now)).toBe('open');
  expect(ratingState(trip({ departureTime: '2026-12-24T13:00:00Z' }), 'me', now)).toBeNull();
  expect(ratingState(trip({ status: 'CANCELLED' }), 'me', now)).toBeNull();
  expect(ratingState(trip({ requests: [{ passengerId: 'me', status: 'PENDING' }] }), 'me', now)).toBeNull();
  expect(ratingState(trip({}), 'other', now)).toBeNull();
});
