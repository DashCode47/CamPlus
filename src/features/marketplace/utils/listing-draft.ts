import { isPhoneNumber } from '../../../core/utils/monetization';
import { parsePrice } from '../../../core/utils/price';
import { ProductCategory } from '../domain/entities/product.entity';

export const MAX_PHOTOS = 4;

export interface ListingDraft {
  title: string;
  category: ProductCategory | null;
  price: string;
  /** Shown as "Consultar" and saved as 0. */
  askPrice: boolean;
  description: string;
  contact: string;
  photos: number;
}

export type ListingProblems = Partial<Record<'photos' | 'title' | 'category' | 'price' | 'description' | 'contact', string>>;

/** The price to save, or null while there is none. */
export const draftPrice = ({ askPrice, price }: Pick<ListingDraft, 'askPrice' | 'price'>): number | null => {
  if (askPrice) {return 0;}
  const value = parsePrice(price);
  return value && value > 0 ? value : null;
};

/** What stops the listing from being published, by field. `savedContact` is the one it had before editing. */
export const listingProblems = (draft: ListingDraft, savedContact: string | null): ListingProblems => {
  const problems: ListingProblems = {};
  const contact = draft.contact.trim();
  if (draft.photos === 0) {problems.photos = 'Agrega al menos una foto.';}
  if (!draft.title.trim()) {problems.title = 'Ponle un título.';}
  if (!draft.category) {problems.category = 'Elige una categoría.';}
  if (draftPrice(draft) === null) {problems.price = 'Escribe un precio o marca "Precio a consultar".';}
  if (!draft.description.trim()) {problems.description = 'Cuenta cómo es.';}
  if (!contact) {
    problems.contact = 'Escribe tu número.';
  } else if (contact !== savedContact?.trim() && !isPhoneNumber(contact)) {
    // Older listings may keep whatever contact they were published with.
    problems.contact = 'Revisa el número: parece incompleto.';
  }
  return problems;
};
