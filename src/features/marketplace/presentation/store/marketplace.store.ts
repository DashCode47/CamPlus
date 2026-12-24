import { create } from 'zustand';
import { listingStatus } from '../../utils/listing-status';
import { Product, ProductCategory } from '../../domain/entities/product.entity';
import { ProductChanges } from '../../domain/repositories/product.repository';
import { ProductRepositoryImpl } from '../../data/repositories/product.repository.impl';

interface MarketplaceState {
  products: Product[];
  isLoading: boolean;
  error: string | null;
  /** The last load of the list / of the saved ones failed (null once it works). */
  productsError: string | null;
  favoritesError: string | null;
  totalProducts: number;
  
  fetchProducts: (params?: { category?: ProductCategory; excludeCategory?: ProductCategory; search?: string; page?: number; limit?: number }) => Promise<void>;
  /** Loads the list on screen again, with its same filters. */
  reloadProducts: () => Promise<void>;
  createProduct: (data: { id?: string; title: string; description: string; price: number; category: ProductCategory; images?: { base64: string; type: string; name: string }[]; contact?: string; authorId: string }) => Promise<void>;
  /** Throws when it can't be saved. `newImages` are uploaded and added after `changes.imageUrls`. */
  updateProduct: (product: Product, changes: ProductChanges, newImages?: { base64: string; type: string; name: string }[]) => Promise<Product>;
  /** Throws when it can't be deleted. */
  deleteProduct: (product: Product) => Promise<void>;

  /** The signed-in user's own listings, sold and expired ones too. */
  myProducts: Product[];
  myProductsError: string | null;
  isLoadingMine: boolean;
  fetchMyProducts: () => Promise<void>;
  /** Clears what belongs to the signed-in student (on logout). */
  reset: () => void;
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

/** Filters of the products now in `products`. */
let loadedQuery: string | null = null;

export const useMarketplaceStore = create<MarketplaceState>((set, get) => ({
  products: [],
  isLoading: false,
  error: null,
  productsError: null,
  favoritesError: null,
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

  reloadProducts: async () => {
    if (loadedQuery) {await get().fetchProducts(JSON.parse(loadedQuery));}
  },

  fetchProducts: async (params) => {
    const query = JSON.stringify(params ?? {});
    set({ isLoading: true, error: null, productsError: null });
    try {
      const { products, total } = await productRepository.getProducts(params);
      loadedQuery = query;
      set({ products, totalProducts: total, isLoading: false });
    } catch (error: any) {
      // Keep the list when it was a refresh of the same one; another category's
      // products must not stay on screen under the new filter.
      set({
        ...(loadedQuery === query ? {} : { products: [] }),
        error: error.message,
        productsError: error.message,
        isLoading: false,
      });
    }
  },

  createProduct: async (data) => {
    // Not `isLoading`: the list is hidden behind the form, and iOS leaves its spinner on.
    set({ error: null });
    const imageUrls: string[] = [];
    try {
      const { images, ...rest } = data;
      for (const img of images ?? []) {
        const url = await productRepository.uploadImage(img);
        imageUrls.push(url);
      }
      const newProduct = await productRepository.createProduct({ ...rest, imageUrls });
      set({ products: [newProduct, ...get().products], myProducts: [newProduct, ...get().myProducts] });
    } catch (error: any) {
      await productRepository.removeImages(imageUrls);
      set({ error: error.message });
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
    set({ isLoadingFavorites: true, favoritesError: null });
    try {
      const favoriteProducts = await productRepository.getFavoriteProducts();
      set({ favoriteProducts, favoriteIds: favoriteProducts.map(p => p.id), isLoadingFavorites: false });
    } catch (error: any) {
      set({ error: error.message, favoritesError: error.message, isLoadingFavorites: false });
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

  updateProduct: async (product, changes, newImages = []) => {
    const uploaded: string[] = [];
    let saved: Product;
    try {
      for (const image of newImages) {
        uploaded.push(await productRepository.uploadImage(image));
      }
      saved = await productRepository.updateProduct(product.id, uploaded.length
        ? { ...changes, imageUrls: [...(changes.imageUrls ?? product.imageUrls), ...uploaded] }
        : changes);
    } catch (error) {
      await productRepository.removeImages(uploaded);
      throw error;
    }
    if (changes.imageUrls) {
      // Photos the author took off the listing.
      productRepository.removeImages(product.imageUrls.filter(url => !saved.imageUrls.includes(url)));
    }
    const swap = (list: Product[]) => list.map(p => (p.id === saved.id ? saved : p));
    const listed = listingStatus(saved) === 'active';
    set(state => ({
      products: listed ? swap(state.products) : state.products.filter(p => p.id !== saved.id),
      favoriteProducts: listed ? swap(state.favoriteProducts) : state.favoriteProducts.filter(p => p.id !== saved.id),
      myProducts: swap(state.myProducts),
    }));
    return saved;
  },

  deleteProduct: async product => {
    await productRepository.deleteProduct(product);
    const drop = (list: Product[]) => list.filter(p => p.id !== product.id);
    set(state => ({
      products: drop(state.products),
      favoriteProducts: drop(state.favoriteProducts),
      myProducts: drop(state.myProducts),
    }));
  },

  myProducts: [],
  myProductsError: null,
  isLoadingMine: false,

  fetchMyProducts: async () => {
    set({ isLoadingMine: true, myProductsError: null });
    try {
      set({ myProducts: await productRepository.getMyProducts(), isLoadingMine: false });
    } catch (error: any) {
      set({ myProductsError: error.message, isLoadingMine: false });
    }
  },

  reset: () => set({ myProducts: [], myProductsError: null, favoriteIds: [], favoriteProducts: [], favoritesError: null }),
}));
