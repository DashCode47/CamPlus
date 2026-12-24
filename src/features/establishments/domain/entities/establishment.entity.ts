export enum PromotionCategory {
  FOOD = 'FOOD',
  DRINKS = 'DRINKS',
  EVENTS = 'EVENTS',
  PARTIES = 'PARTIES',
  OTHER = 'OTHER'
}

export interface Promotion {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  startDate: string;
  endDate: string;
  category: PromotionCategory;
  discount?: number;
  /** What the student has to do at the business to get it. */
  howToUse?: string | null;
  conditions?: string | null;
  isActive: boolean;
  establishmentId: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * A promotion students can use right now: switched on, already started and not expired.
 * `is_active` alone is not enough: nobody switches a promotion off when its end date passes.
 */
export const isPromotionAvailable = (promotion: Promotion, now: Date = new Date()): boolean => {
  if (!promotion.isActive) {return false;}
  const time = now.getTime();
  if (promotion.startDate && new Date(promotion.startDate).getTime() > time) {return false;}
  if (promotion.endDate && new Date(promotion.endDate).getTime() < time) {return false;}
  return true;
};

export interface Establishment {
  id: string;
  name: string;
  description: string;
  address: string;
  phone: string;
  email: string;
  imageUrl?: string;
  website?: string;
  instagram?: string;
  tiktok?: string;
  isActive: boolean;
  /** True only while the business' paid featured period is active. */
  isFeatured: boolean;
  featuredUntil?: string | null;
  sponsorTier?: 'BASIC' | 'PREMIUM' | null;
  createdAt: string;
  updatedAt: string;
  promotions: Promotion[];
}
