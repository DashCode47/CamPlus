import { valley } from '../../../config/colors';

/** Lamps are not all the same color. */
export const LAMPS = [valley.maiz, '#FFE08A', '#FFA864'];
export const BUILDING_COLUMNS = 6;
const MAX_WINDOWS = 24;

/** The building grows with its confessions, so a few of them never look lost in it. */
export const windowCount = (confessions: number): number => (confessions <= 5 ? 12 : confessions <= 11 ? 18 : MAX_WINDOWS);

const hash = (id: string): number => {
  let h = 0;
  for (let i = 0; i < id.length; i++) {h = (h * 31 + id.charCodeAt(i)) % 1000003;}
  return h;
};

/** Always the same for a confession, so it keeps its light and its neighbour wherever it is shown. */
export const lampFor = (id: string): string => LAMPS[hash(id) % LAMPS.length];
export const silhouetteFor = (id: string): number => Math.floor(hash(id) / LAMPS.length) % 3;

/** From 0.5 (nobody liked it yet) to 1: how strong the light is. */
export const brightness = (likes: number): number => Math.min(1, 0.5 + Math.max(0, likes) * 0.08);

/** Which confession is behind each window. 7 shares no factor with 12, 18 or 24, so each gets its own, well spread. */
export const windowSlots = <T>(confessions: T[]): (T | null)[] => {
  const count = windowCount(confessions.length);
  const slots: (T | null)[] = Array(count).fill(null);
  confessions.slice(0, count).forEach((c, i) => {slots[(i * 7 + 2) % count] = c;});
  return slots;
};
