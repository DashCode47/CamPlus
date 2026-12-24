export type ProductCategory = 'BOOKS' | 'UNIFORMS' | 'TECHNOLOGY' | 'HOME' | 'HOUSING' | 'SERVICES' | 'OTHER';

export interface ProductAuthor {
  id: string;
  name: string;
  avatarUrl: string | null;
  career?: string | null;
}

export interface Product {
  id: string;
  title: string;
  description: string;
  price: number;
  category: ProductCategory;
  imageUrl: string | null;
  imageUrls: string[];
  authorId: string;
  author?: ProductAuthor;
  contact?: string;
  /** False only when an administrator took it down. */
  isActive: boolean;
  soldAt: string | null;
  /** After this date only its author sees it, until it is renewed. */
  expiresAt: string | null;
  /** True only while the paid featured period is active. */
  isFeatured: boolean;
  featuredUntil?: string | null;
  createdAt: string;
  updatedAt: string;
}
