import { Product, ProductCategory } from '../entities/product.entity';

export interface IProductRepository {
  getProducts(params?: { category?: ProductCategory; search?: string; page?: number; limit?: number }): Promise<{ products: Product[]; total: number }>;
  getProductById(id: string): Promise<Product | null>;
  createProduct(data: { title: string; description: string; price: number; category: ProductCategory; imageUrls?: string[]; contact?: string; authorId: string }): Promise<Product>;
  updateProduct(id: string, data: Partial<Product>): Promise<Product>;
  deleteProduct(id: string): Promise<void>;
  uploadImage(file: { base64: string; type: string; name: string }): Promise<string>;
  /** Ids of the products the signed-in user saved. */
  getFavoriteIds(): Promise<string[]>;
  /** The signed-in user's saved products that are still listed, newest save first. */
  getFavoriteProducts(): Promise<Product[]>;
  addFavorite(productId: string): Promise<void>;
  removeFavorite(productId: string): Promise<void>;
}
