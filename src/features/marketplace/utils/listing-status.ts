import { Product } from '../domain/entities/product.entity';

/** How long a listing stays up before its author has to renew it (the database caps it too). */
export const LISTING_DAYS = 60;
const DAY = 24 * 60 * 60 * 1000;
/** From here on, the author sees how many days are left and can renew. */
export const RENEW_WINDOW_DAYS = 14;

/** `removed`: taken down by an administrator; its author can only delete it. */
export type ListingStatus = 'active' | 'sold' | 'expired' | 'removed';

type Listing = Pick<Product, 'isActive' | 'soldAt' | 'expiresAt'>;

export const listingStatus = (listing: Listing, now: Date = new Date()): ListingStatus => {
  if (!listing.isActive) {return 'removed';}
  if (listing.soldAt) {return 'sold';}
  if (listing.expiresAt && new Date(listing.expiresAt).getTime() <= now.getTime()) {return 'expired';}
  return 'active';
};

/** Whole days left, counting today as at least 1 while it is up. */
export const daysLeft = (listing: Listing, now: Date = new Date()): number =>
  listing.expiresAt ? Math.max(0, Math.ceil((new Date(listing.expiresAt).getTime() - now.getTime()) / DAY)) : LISTING_DAYS;

export const renewedUntil = (now: Date = new Date()): string =>
  new Date(now.getTime() + LISTING_DAYS * DAY).toISOString();
