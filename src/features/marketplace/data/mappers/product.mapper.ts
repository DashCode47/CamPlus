import { Product, ProductCategory } from '../../domain/entities/product.entity';
import { isCurrentlyFeatured } from '../../../../core/utils/monetization';

export class ProductMapper {
  static toEntity(model: any): Product {
    return {
      id: model.id,
      title: model.title,
      // Some listings were saved with escaped line breaks ("\\n" as text);
      // show them as real line breaks.
      description: typeof model.description === 'string'
        ? model.description.replace(/(?:\\r)?\\n/g, '\n')
        : model.description,
      price: model.price,
      category: model.category as ProductCategory,
      imageUrl: model.imageUrl,
      imageUrls: Array.isArray(model.imageUrls) ? model.imageUrls : (model.imageUrl ? [model.imageUrl] : []),
      authorId: model.authorId,
      // Accepts the author already renamed by the repository or the raw profiles
      // row (create/update pass the row straight through).
      author: model.author ? {
        id: model.author.id,
        name: model.author.name ?? model.author.full_name ?? '',
        avatarUrl: model.author.avatarUrl ?? model.author.avatar_url ?? null,
        career: model.author.career ?? null,
      } : undefined,
      contact: model.contact,
      isActive: model.isActive,
      soldAt: model.sold_at ?? null,
      expiresAt: model.expires_at ?? null,
      isFeatured: isCurrentlyFeatured(model.isFeatured, model.featuredUntil),
      featuredUntil: model.featuredUntil ?? null,
      createdAt: model.created_at ?? model.createdAt,
      updatedAt: model.updated_at ?? model.updatedAt,
    };
  }
}
