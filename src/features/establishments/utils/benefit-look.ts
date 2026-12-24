import { valley } from '../../../config/colors';
import { seedFrom } from '../../events/presentation/posters/poster-art';
import { Establishment, Promotion, PromotionCategory } from '../domain/entities/establishment.entity';

export interface PromotionLook {
  label: string;
  icon: string;
  /** Stub of the ticket and chip. `ink` is read on it. */
  color: string;
  ink: string;
}

export const PROMOTION_LOOKS: Record<PromotionCategory, PromotionLook> = {
  FOOD: { label: 'Comida', icon: 'silverware-fork-knife', color: valley.maiz, ink: valley.noche },
  DRINKS: { label: 'Bebidas', icon: 'cup', color: valley.cielo, ink: valley.noche },
  EVENTS: { label: 'Eventos', icon: 'calendar-star', color: '#FFA9C6', ink: valley.noche },
  PARTIES: { label: 'Fiestas', icon: 'party-popper', color: valley.noche, ink: '#FFFFFF' },
  OTHER: { label: 'Otros', icon: 'tag', color: '#5DBB63', ink: valley.noche },
};

export const promotionLook = (category?: string): PromotionLook =>
  PROMOTION_LOOKS[category as PromotionCategory] ?? PROMOTION_LOOKS.OTHER;

/** Filter chips. Without `categories`, everything. */
export const BENEFIT_FILTERS: { label: string; categories?: PromotionCategory[]; color: string; ink: string }[] = [
  { label: 'Todos', color: valley.selva, ink: '#FFFFFF' },
  { ...PROMOTION_LOOKS.FOOD, categories: [PromotionCategory.FOOD] },
  { ...PROMOTION_LOOKS.DRINKS, categories: [PromotionCategory.DRINKS] },
  // Parties go here too: they had no chip and only showed under "Todos".
  { ...PROMOTION_LOOKS.EVENTS, label: 'Entretenimiento', categories: [PromotionCategory.EVENTS, PromotionCategory.PARTIES] },
  { ...PROMOTION_LOOKS.OTHER, categories: [PromotionCategory.OTHER] },
];

/** What goes huge on the ticket ("20%", "2x1") and the title below, when it says something more. */
export const offerOf = (promotion: Pick<Promotion, 'title' | 'discount'>): { big: string | null; title: string | null } => {
  const title = promotion.title?.trim() || null;
  const deal = title?.match(/\b\d+\s?x\s?\d+\b/i)?.[0].replace(/\s/g, '').toLowerCase() ?? null;
  const big = promotion.discount && promotion.discount > 0 ? `${promotion.discount}%` : deal;
  if (!big) {return { big: null, title: title ?? 'Promoción especial' };}
  // "50% off" under a huge "50%" only repeats it.
  const rest = title?.toLowerCase().replace(/\s/g, '').replace(big, '').replace(/^(de)?(off|descuento|dcto\.?)?[!.]*$/, '');
  return { big, title: rest ? title : null };
};

/** "5 mar", or null when there is no valid date. */
export const shortDate = (value?: string): string | null => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
    : null;
};

const SIGNS = [
  { color: valley.selva, ink: '#FFFFFF' },
  { color: valley.maiz, ink: valley.noche },
  { color: valley.noche, ink: '#FFFFFF' },
  { color: valley.cielo, ink: valley.noche },
  { color: '#B81B52', ink: '#FFFFFF' },
  { color: '#FFA864', ink: valley.noche },
];

/** Same business, same sign. */
export const signFor = (id: string) => SIGNS[seedFrom(id) % SIGNS.length];

/** The street: a featured business takes the whole block, the rest go in pairs. */
export const toBlocks = (places: Establishment[]): Establishment[][] => {
  const blocks: Establishment[][] = [];
  let open: Establishment[] | null = null;
  for (const place of places) {
    if (place.isFeatured) {
      blocks.push([place]);
    } else if (open) {
      open.push(place);
      open = null;
    } else {
      open = [place];
      blocks.push(open);
    }
  }
  return blocks;
};
