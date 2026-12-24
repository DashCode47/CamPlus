import { valley } from '../../../config/colors';
import { seedFrom } from '../../events/presentation/posters/poster-art';

export const ROOF_HEIGHT = 54;

const HOUSES = [
  { roof: valley.achiote, wall: '#FFE3D6' },
  { roof: valley.noche, wall: valley.cielo },
  { roof: valley.selva, wall: '#BFE3B4' },
  { roof: '#B81B52', wall: '#FFC4D6' },
];

/** Same listing, same house. `roof` is a path as wide as the card and ROOF_HEIGHT tall. */
export const houseFor = (id: string, width: number) => {
  const seed = seedFrom(id);
  const h = ROOF_HEIGHT;
  const w = width;
  const roofs = [
    // Gable with a chimney
    `M0 ${h}L${w / 2} 4L${w} ${h}zM${w * 0.72} 6h26v30h-26z`,
    // Two gables
    `M0 ${h}L${w / 4} 6L${w / 2} ${h}zM${w / 2} ${h}L${w * 0.75} 6L${w} ${h}z`,
    // Flat roof with a water tank
    `M0 ${h}v-16h${w}v16zM${w * 0.7} ${h - 16}v-20a22 14 0 0 1 44 0v20z`,
    // Lean-to
    `M0 ${h}V${h - 10}L${w * 0.82} 8H${w}V${h}z`,
  ];
  return { ...HOUSES[seed % HOUSES.length], path: roofs[Math.floor(seed / HOUSES.length) % roofs.length] };
};
