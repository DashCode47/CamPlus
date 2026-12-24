import { Product, ProductCategory } from '../entities/product.entity';

/** What an author can change. Fields left out stay as they are. */
export type ProductChanges = Partial<
  Pick<Product, 'title' | 'description' | 'price' | 'category' | 'contact' | 'imageUrls' | 'soldAt' | 'expiresAt'>
>;

export interface IProductRepository {
  getProducts(params?: { category?: ProductCategory; excludeCategory?: ProductCategory; search?: string; page?: number; limit?: number }): Promise<{ products: Product[]; total: number }>;
  getProductById(id: string): Promise<Product | null>;
  /** `id` can be chosen beforehand: a rental's house is drawn from it, so its preview is the real one. */
  createProduct(data: { id?: string; title: string; description: string; price: number; category: ProductCategory; imageUrls?: string[]; contact?: string; authorId: string }): Promise<Product>;
  /** The signed-in user's own listings, sold and expired ones too, newest first. */
  getMyProducts(): Promise<Product[]>;
  updateProduct(id: string, data: ProductChanges): Promise<Product>;
  /** Deletes the listing and its photos for good. */
  deleteProduct(product: Product): Promise<void>;
  /** Deletes photos no listing uses any more. Never fails: at worst a file stays behind. */
  removeImages(urls: string[]): Promise<void>;
  uploadImage(file: { base64: string; type: string; name: string }): Promise<string>;
  /** Ids of the products the signed-in user saved. */
  getFavoriteIds(): Promise<string[]>;
  /** The signed-in user's saved products that are still listed, newest save first. */
  getFavoriteProducts(): Promise<Product[]>;
  addFavorite(productId: string): Promise<void>;
  removeFavorite(productId: string): Promise<void>;
}
