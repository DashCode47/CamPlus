import { valley } from '../../../config/colors';
import { seedFrom } from '../../events/presentation/posters/poster-art';

/** The valley from above. Every trip gets its own road, and the light of its departure hour. */

export interface MapLight {
  base: string;
  fields: string[];
  road: string;
  edge: string;
  start: string;
  end: string;
}

export const LIGHTS: Record<'day' | 'dusk' | 'night', MapLight> = {
  day: {
    base: '#BFE6C8',
    fields: ['#A6DBB4', '#8FD09F', '#D7EE9A', '#FFDF7A', '#7CC48F'],
    road: valley.selva,
    edge: '#FFFFFF',
    start: valley.buganvilla,
    end: valley.noche,
  },
  dusk: {
    base: '#F9BE8F',
    fields: ['#FFD29E', '#F29E6B', '#FFDF7A', '#E2866A', '#C9708A'],
    road: '#3B1F57',
    edge: '#FFF3E0',
    start: valley.buganvilla,
    end: valley.noche,
  },
  night: {
    base: '#221E55',
    fields: ['#2B2668', '#1D1A4A', '#36327C', '#1B3D55', '#3E3380'],
    road: '#0B0A26',
    edge: '#8F8BD0',
    start: valley.buganvilla,
    end: valley.cielo,
  },
};

export const lightAt = (date: Date): MapLight => {
  const hour = date.getHours() + date.getMinutes() / 60;
  if (hour < 5.5 || hour >= 18.5) {return LIGHTS.night;}
  return hour < 7 || hour >= 16.75 ? LIGHTS.dusk : LIGHTS.day;
};

const generator = (seed: number) => {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
};

/** Fields as one path per color: quarter circles, triangles and squares on a grid. */
export const fieldPaths = (id: string, width: number, height: number, tile: number, colors: string[]) => {
  const random = generator(seedFrom(id));
  random();
  const layers = colors.map(color => ({ color, d: '' }));
  const t = tile;
  for (let y = 0; y < height; y += t) {
    for (let x = 0; x < width; x += t) {
      const layer = layers[Math.floor(random() * layers.length)];
      layer.d += [
        `M${x} ${y}h${t}a${t} ${t} 0 0 1 ${-t} ${t}z`,
        `M${x + t} ${y + t}h${-t}a${t} ${t} 0 0 1 ${t} ${-t}z`,
        `M${x} ${y}h${t}v${t}h${-t}z`,
        `M${x} ${y + t}h${t}v${-t}z`,
      ][Math.floor(random() * 4)];
    }
  }
  return layers.filter(l => l.d);
};

export interface Point { x: number; y: number }
/** Cubic curves one after the other: start, then two controls and an end for each. */
export type Road = Point[];

const at = (x: number, y: number): Point => ({ x, y });

/** The road of a trip's card, from left to right. */
export const roadFor = (id: string, width: number, height: number): Road => {
  const seed = seedFrom(id);
  const flip = seed % 2 === 1;
  const w = width;
  // Heights as a fraction of the card; flipped, the road goes down instead of up,
  // but stops short of the bottom, where the price hangs.
  const h = (f: number) => height * (flip ? 0.06 + (1 - f) * 0.7 : f);
  const start = at(30, h(0.68));
  const end = at(w - 34, h(0.3));
  const middles: Point[][] = [
    [at(w * 0.3, h(0.72)), at(w * 0.24, h(0.2)), at(w * 0.44, h(0.26)), at(w * 0.66, h(0.32)), at(w * 0.62, h(0.86)), end],
    [at(w * 0.24, h(0.1)), at(w * 0.34, h(0.1)), at(w * 0.5, h(0.5)), at(w * 0.64, h(0.86)), at(w * 0.76, h(0.8)), end],
    [at(w * 0.34, h(0.94)), at(w * 0.4, h(0.6)), at(w * 0.52, h(0.6)), at(w * 0.68, h(0.6)), at(w * 0.68, h(0.14)), end],
  ];
  return [start, ...middles[Math.floor(seed / 2) % middles.length]];
};

/** The road of the full-width map in the detail, clear of the back button and the price. */
export const detailRoad = (id: string, width: number): Road =>
  roadFor(id, width, 150).map(p => at(p.x, p.y + 118));

/** The big map's road: from the "desde" sign, at the top left, to the "hasta" one, at the bottom right. */
export const signRoad = (width: number, height: number): Road => {
  const w = width;
  return [
    at(44, 40),
    at(44, height * 0.62),
    at(w * 0.24, height * 0.6),
    at(w * 0.5, height * 0.5),
    at(w * 0.78, height * 0.4),
    at(w - 44, height * 0.36),
    at(w - 44, height - 40),
  ];
};

/** The big map's road when a card covers its lower half. */
export const upperRoad = (width: number): Road => [
  at(40, 78),
  at(width * 0.26, 84),
  at(width * 0.24, 28),
  at(width * 0.46, 36),
  at(width * 0.66, 44),
  at(width * 0.68, 92),
  at(width - 44, 44),
];

export const roadPath = (road: Road): string => {
  const n = (p: Point) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  let d = `M${n(road[0])}`;
  for (let i = 1; i + 2 < road.length; i += 3) {d += `C${n(road[i])} ${n(road[i + 1])} ${n(road[i + 2])}`;}
  return d;
};

/** Points along the road, with the direction of travel in degrees, to move the car over it. */
export const roadStops = (road: Road, steps = 16) => {
  const stops: { x: number; y: number; angle: number }[] = [];
  for (let i = 0; i + 3 < road.length; i += 3) {
    const [a, b, c, d] = road.slice(i, i + 4);
    for (let s = i === 0 ? 0 : 1; s <= steps; s++) {
      const t = s / steps;
      const u = 1 - t;
      const axis = (k: 'x' | 'y') => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k];
      const slope = (k: 'x' | 'y') => 3 * u * u * (b[k] - a[k]) + 6 * u * t * (c[k] - b[k]) + 3 * t * t * (d[k] - c[k]);
      stops.push({ x: axis('x'), y: axis('y'), angle: (Math.atan2(slope('y'), slope('x')) * 180) / Math.PI });
    }
  }
  return stops;
};
