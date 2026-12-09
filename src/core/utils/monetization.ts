import { Linking } from 'react-native';

/**
 * An item is featured only while it is flagged and its paid period has not expired.
 */
export const isCurrentlyFeatured = (
  isFeatured?: boolean | null,
  featuredUntil?: string | null,
): boolean => {
  if (!isFeatured) return false;
  if (!featuredUntil) return true;
  return new Date(featuredUntil).getTime() > Date.now();
};

/**
 * Stable sort that moves featured items to the top while keeping the original order.
 */
export const sortFeaturedFirst = <T extends { isFeatured?: boolean }>(items: T[]): T[] =>
  items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => Number(!!b.item.isFeatured) - Number(!!a.item.isFeatured) || a.index - b.index)
    .map(({ item }) => item);

/** Ecuador uses US dollars. */
/** Precio para listados: 0 o vacío se muestra como "Consultar" (servicios sin precio fijo). */
export const formatListingPrice = (value: number, perMonth = false): string => {
  const amount = Number(value) || 0;
  if (amount <= 0) return 'Consultar';
  return perMonth ? `${formatUSD(amount)}/mes` : formatUSD(amount);
};

export const formatUSD = (value: number): string => {
  const amount = Number(value) || 0;
  const hasCents = Math.round(amount * 100) % 100 !== 0;
  return `$${amount.toLocaleString('en-US', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
};

/** Converts a local Ecuadorian number (09xxxxxxxx) to international format (5939xxxxxxxx). */
export const toEcuadorInternational = (phone: string): string => {
  const digits = phone.replace(/\D/g, '');
  return digits.startsWith('0') ? `593${digits.slice(1)}` : digits;
};

export const isPhoneNumber = (value?: string | null): boolean =>
  !!value && /^\+?[\d\s-]{7,}$/.test(value.trim());

/** Opens WhatsApp with an optional prefilled message. Returns false if there is no valid phone. */
export const openWhatsApp = async (phone: string, message?: string): Promise<boolean> => {
  if (!isPhoneNumber(phone)) return false;
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  await Linking.openURL(`https://wa.me/${toEcuadorInternational(phone)}${text}`);
  return true;
};
