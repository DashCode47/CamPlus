import { valley } from '../../../../config/colors';

/** The art is a 4x4 grid; the two top-left cells stay empty for the date. */
export const ART_SIZE = 296;
const CELL = ART_SIZE / 4;

export interface PosterPalette {
  background: string;
  shapes: string[];
  /** Text on the background. */
  ink: string;
}

export const POSTER_PALETTES: PosterPalette[] = [
  { background: valley.noche, shapes: [valley.buganvilla, valley.cielo, valley.maiz], ink: '#FFFFFF' },
  { background: valley.maiz, shapes: [valley.selva, valley.achiote, '#FFFFFF'], ink: valley.noche },
  { background: '#B81B52', shapes: [valley.maiz, valley.noche, '#FFC4D6'], ink: '#FFFFFF' },
  { background: valley.selva, shapes: [valley.maiz, valley.cielo, '#5DBB63'], ink: '#FFFFFF' },
  { background: valley.cielo, shapes: [valley.noche, valley.achiote, '#FFFFFF'], ink: valley.noche },
];

/** Same id, same poster: always, on every phone. */
export const seedFrom = (id: string): number => {
  let h = 7;
  for (let i = 0; i < id.length; i++) {h = (h * 31 + id.charCodeAt(i)) % 2147483647;}
  return h || 1;
};

export const paletteFor = (id: string) => POSTER_PALETTES[seedFrom(id) % POSTER_PALETTES.length];

const circle = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`;

/** One path per color, so a poster is drawn with three or four shapes. */
export const posterPaths = (id: string): { d: string; color: string }[] => {
  const { background, shapes } = paletteFor(id);
  let state = seedFrom(id);
  const random = () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
  random();
  const layers = shapes.map(color => ({ color, d: '' }));
  const holes = { color: background, d: '' };
  const s = CELL;
  const h = s / 2;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      if (row === 0 && col < 2) {continue;}
      const x = col * s;
      const y = row * s;
      const layer = layers[Math.floor(random() * layers.length)];
      switch (Math.floor(random() * 6)) {
        case 0: layer.d += `M${x} ${y}h${s}a${s} ${s} 0 0 1 ${-s} ${s}z`; break;
        case 1: layer.d += `M${x + s} ${y + s}h${-s}a${s} ${s} 0 0 1 ${s} ${-s}z`; break;
        case 2: layer.d += circle(x + h, y + h, h); break;
        case 3: layer.d += `M${x} ${y + s}h${s}v${-s}z`; break;
        case 4: layer.d += `M${x} ${y + h}a${h} ${h} 0 0 1 ${s} 0zM${x} ${y + s}a${h} ${h} 0 0 1 ${s} 0z`; break;
        default:
          layer.d += `M${x} ${y}h${s}v${s}h${-s}z`;
          holes.d += circle(x + h, y + h, s / 4);
      }
    }
  }
  return [...layers, holes].filter(l => l.d);
};
