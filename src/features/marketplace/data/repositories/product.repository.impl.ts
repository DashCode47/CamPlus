import { supabase } from '../../../../lib/supabase';
import { Product, ProductCategory } from '../../domain/entities/product.entity';
import { IProductRepository, ProductChanges } from '../../domain/repositories/product.repository';
import { ProductMapper } from '../mappers/product.mapper';
import { sortFeaturedFirst } from '../../../../core/utils/monetization';
import { storagePath } from '../../../../core/utils/storage-path';
import { listingStatus } from '../../utils/listing-status';

// The table is `products` (timestamps are created_at / updated_at).
const PRODUCTS_TABLE = 'products';
const FAVORITES_TABLE = 'product_favorites';

const currentUserId = async (): Promise<string | undefined> => {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.user?.id;
};
// Seller fields shown on cards and in the detail screen.
const PRODUCT_SELECT = '*, author:profiles!authorId(id, full_name, avatar_url, career)';

export class ProductRepositoryImpl implements IProductRepository {
  async getProducts(params?: { category?: ProductCategory; excludeCategory?: ProductCategory; search?: string; page?: number; limit?: number }) {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from(PRODUCTS_TABLE)
      .select(PRODUCT_SELECT, { count: 'exact' })
      .eq('isActive', true)
      // Authors can read their own sold and expired listings, so leave them out here.
      .is('sold_at', null)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .range(from, to);

    if (params?.category) {
      query = query.eq('category', params.category);
    }

    if (params?.excludeCategory) {
      query = query.neq('category', params.excludeCategory);
    }

    if (params?.search) {
      query = query.or(`title.ilike.%${params.search}%,description.ilike.%${params.search}%`);
    }

    const { data, error, count } = await query;

    if (error) throw error;

    const products = (data || []).map(item => {
      const mappedItem = {
        ...item,
        author: item.author ? {
          id: item.author.id,
          name: item.author.full_name,
          avatarUrl: item.author.avatar_url,
          career: item.author.career ?? null,
        } : undefined
      };
      return ProductMapper.toEntity(mappedItem);
    });

    return {
      // Paid (featured) listings appear first; works before and after the monetization migration.
      products: sortFeaturedFirst(products),
      total: count || 0,
    };
  }

  async getProductById(id: string): Promise<Product | null> {
    const { data, error } = await supabase
      .from(PRODUCTS_TABLE)
      .select(PRODUCT_SELECT)
      .eq('id', id)
      .single();

    if (error) return null;

    const mappedItem = {
      ...data,
      author: data.author ? {
        id: data.author.id,
        name: data.author.full_name,
        avatarUrl: data.author.avatar_url,
        career: data.author.career ?? null,
      } : undefined
    };

    return ProductMapper.toEntity(mappedItem);
  }

  async createProduct(data: { id?: string; title: string; description: string; price: number; category: ProductCategory; imageUrls?: string[]; contact?: string; authorId: string }): Promise<Product> {
    const urls = data.imageUrls ?? [];
    const { data: product, error } = await supabase
      .from(PRODUCTS_TABLE)
      .insert({
        ...(data.id ? { id: data.id } : null),
        title: data.title,
        description: data.description,
        price: data.price,
        category: data.category,
        imageUrl: urls[0] || null,
        imageUrls: urls,
        contact: data.contact || null,
        authorId: data.authorId,
        isActive: true,
      })
      .select(PRODUCT_SELECT)
      .single();

    if (error) throw error;

    return ProductMapper.toEntity(product);
  }

  async getMyProducts(): Promise<Product[]> {
    const userId = await currentUserId();
    if (!userId) return [];
    const { data, error } = await supabase
      .from(PRODUCTS_TABLE)
      .select(PRODUCT_SELECT)
      .eq('authorId', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map(row => ProductMapper.toEntity(row));
  }

  async updateProduct(id: string, data: ProductChanges): Promise<Product> {
    const { imageUrls, soldAt, expiresAt, ...plain } = data;
    const { data: product, error } = await supabase
      .from(PRODUCTS_TABLE)
      .update({
        ...plain,
        ...(imageUrls ? { imageUrls, imageUrl: imageUrls[0] ?? null } : {}),
        ...(soldAt !== undefined ? { sold_at: soldAt } : {}),
        ...(expiresAt !== undefined ? { expires_at: expiresAt } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select(PRODUCT_SELECT)
      .single();

    if (error) throw error;

    return ProductMapper.toEntity(product);
  }

  async deleteProduct(product: Product): Promise<void> {
    const { data, error } = await supabase
      .from(PRODUCTS_TABLE)
      .delete()
      .eq('id', product.id)
      .select('id');

    if (error) throw error;
    // Without permission the database deletes nothing and gives no error.
    if (!data?.length) throw new Error('No se pudo eliminar');
    await this.removeImages(product.imageUrls);
  }

  async removeImages(urls: string[]): Promise<void> {
    const paths = urls.map(url => storagePath(url, 'posts')).filter((path): path is string => !!path);
    if (!paths.length) return;
    try {
      await supabase.storage.from('posts').remove(paths);
    } catch {
      // the listing is already right; a leftover file harms nobody
    }
  }

  async getFavoriteIds(): Promise<string[]> {
    const userId = await currentUserId();
    if (!userId) return [];
    const { data, error } = await supabase
      .from(FAVORITES_TABLE)
      .select('product_id')
      .eq('user_id', userId);
    if (error) throw error;
    return (data ?? []).map(row => row.product_id);
  }

  async getFavoriteProducts(): Promise<Product[]> {
    const userId = await currentUserId();
    if (!userId) return [];
    const { data, error } = await supabase
      .from(FAVORITES_TABLE)
      .select(`created_at, product:products(${PRODUCT_SELECT})`)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? [])
      .map((row: any) => row.product)
      // One that was sold, expired or taken down stays saved but isn't shown.
      .filter(Boolean)
      .map((product: any) => ProductMapper.toEntity(product))
      .filter(product => listingStatus(product) === 'active');
  }

  async addFavorite(productId: string): Promise<void> {
    const userId = await currentUserId();
    if (!userId) throw new Error('User not authenticated');
    const { error } = await supabase
      .from(FAVORITES_TABLE)
      .upsert({ user_id: userId, product_id: productId }, { onConflict: 'user_id,product_id', ignoreDuplicates: true });
    if (error) throw error;
  }

  async removeFavorite(productId: string): Promise<void> {
    const userId = await currentUserId();
    if (!userId) throw new Error('User not authenticated');
    const { error } = await supabase
      .from(FAVORITES_TABLE)
      .delete()
      .eq('user_id', userId)
      .eq('product_id', productId);
    if (error) throw error;
  }

  async uploadImage(file: { base64: string; type: string; name: string }): Promise<string> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const fileExt = file.name.split('.').pop() || 'jpg';
    const fileName = `${user.id}/${Date.now()}.${fileExt}`;

    const binary = atob(file.base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

    const { data, error } = await supabase.storage
      .from('posts')
      .upload(fileName, bytes, { contentType: file.type });

    if (error) throw error;

    const { data: { publicUrl } } = supabase.storage
      .from('posts')
      .getPublicUrl(data.path);

    return publicUrl;
  }
}
