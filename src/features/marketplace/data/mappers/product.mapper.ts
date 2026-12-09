import { Product, ProductCategory } from '../../domain/entities/product.entity';
import { isCurrentlyFeatured } from '../../../../core/utils/monetization';

export class ProductMapper {
  static toEntity(model: any): Product {
    return {
      id: model.id,
      title: model.title,
      description: model.description,
      price: model.price,
      category: model.category as ProductCategory,
      imageUrl: model.imageUrl,
      imageUrls: Array.isArray(model.imageUrls) ? model.imageUrls : (model.imageUrl ? [model.imageUrl] : []),
      authorId: model.authorId,
      author: model.author ? {
        id: model.author.id,
        name: model.author.name,
        avatarUrl: model.author.avatarUrl
      } : undefined,
      contact: model.contact,
      isActive: model.isActive,
      isFeatured: isCurrentlyFeatured(model.isFeatured, model.featuredUntil),
      featuredUntil: model.featuredUntil ?? null,
      createdAt: model.created_at ?? model.createdAt,
      updatedAt: model.updated_at ?? model.updatedAt,
    };
  }
}
