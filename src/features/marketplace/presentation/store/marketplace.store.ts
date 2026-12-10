import { create } from 'zustand';
import { Product, ProductCategory } from '../../domain/entities/product.entity';
import { ProductRepositoryImpl } from '../../data/repositories/product.repository.impl';

interface MarketplaceState {
  products: Product[];
  isLoading: boolean;
  error: string | null;
  totalProducts: number;
  
  fetchProducts: (params?: { category?: ProductCategory; search?: string; page?: number; limit?: number }) => Promise<void>;
  createProduct: (data: { title: string; description: string; price: number; category: ProductCategory; images?: { base64: string; type: string; name: string }[]; contact?: string; authorId: string }) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  /** One product by id (shared links open a product the list may not have). Null if missing or removed. */
  fetchProductById: (id: string) => Promise<Product | null>;

  /** Ids the user saved; drives the save button everywhere. */
  favoriteIds: string[];
  /** Full saved products, for the "Guardados" filter. */
  favoriteProducts: Product[];
  isLoadingFavorites: boolean;
  fetchFavoriteIds: () => Promise<void>;
  fetchFavoriteProducts: () => Promise<void>;
  /** Saves or un-saves right away on screen, then undoes it if the server refuses. */
  toggleFavorite: (product: Product) => Promise<void>;
}

const productRepository = new ProductRepositoryImpl();

export const useMarketplaceStore = create<MarketplaceState>((set, get) => ({
  products: [],
  isLoading: false,
  error: null,
  totalProducts: 0,

  fetchProductById: async (id) => {
    const cached = get().products.find(p => p.id === id);
    if (cached) return cached;
    try {
      return await productRepository.getProductById(id);
    } catch {
      return null;
    }
  },

  fetchProducts: async (params) => {
    set({ isLoading: true, error: null });
    try {
      const { products, total } = await productRepository.getProducts(params);
      set({ products, totalProducts: total, isLoading: false });
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  createProduct: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const { images, ...rest } = data;
      const imageUrls: string[] = [];
      for (const img of images ?? []) {
        const url = await productRepository.uploadImage(img);
        imageUrls.push(url);
      }
      const newProduct = await productRepository.createProduct({ ...rest, imageUrls });
      set({ products: [newProduct, ...get().products], isLoading: false });
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  favoriteIds: [],
  favoriteProducts: [],
  isLoadingFavorites: false,

  fetchFavoriteIds: async () => {
    try {
      set({ favoriteIds: await productRepository.getFavoriteIds() });
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  fetchFavoriteProducts: async () => {
    set({ isLoadingFavorites: true });
    try {
      const favoriteProducts = await productRepository.getFavoriteProducts();
      set({ favoriteProducts, favoriteIds: favoriteProducts.map(p => p.id), isLoadingFavorites: false });
    } catch (error: any) {
      set({ error: error.message, isLoadingFavorites: false });
    }
  },

  toggleFavorite: async (product) => {
    const { favoriteIds, favoriteProducts } = get();
    const wasSaved = favoriteIds.includes(product.id);
    set(wasSaved
      ? { favoriteIds: favoriteIds.filter(id => id !== product.id), favoriteProducts: favoriteProducts.filter(p => p.id !== product.id) }
      : { favoriteIds: [...favoriteIds, product.id], favoriteProducts: [product, ...favoriteProducts] });
    try {
      if (wasSaved) await productRepository.removeFavorite(product.id);
      else await productRepository.addFavorite(product.id);
    } catch (error: any) {
      set({ favoriteIds, favoriteProducts, error: error.message });
      throw error;
    }
  },

  deleteProduct: async (id) => {
    try {
      await productRepository.deleteProduct(id);
      set({ products: get().products.filter(p => p.id !== id) });
    } catch (error: any) {
      set({ error: error.message });
    }
  },
}));
