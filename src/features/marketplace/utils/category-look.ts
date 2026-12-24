import { valley } from '../../../config/colors';
import { Product, ProductCategory } from '../domain/entities/product.entity';

export interface CategoryLook {
  label: string;
  icon: string;
  /** Awning, chip and picture background. `ink` is read on it. */
  color: string;
  ink: string;
}

export const CATEGORY_LOOKS: Record<ProductCategory, CategoryLook> = {
  BOOKS: { label: 'Libros', icon: 'book-open-page-variant', color: valley.cielo, ink: valley.noche },
  TECHNOLOGY: { label: 'Tecnología', icon: 'laptop', color: valley.noche, ink: '#FFFFFF' },
  UNIFORMS: { label: 'Uniformes', icon: 'tshirt-crew', color: valley.maiz, ink: valley.noche },
  HOME: { label: 'Hogar', icon: 'sofa', color: '#5DBB63', ink: valley.noche },
  HOUSING: { label: 'Arriendo', icon: 'home-variant', color: valley.selva, ink: '#FFFFFF' },
  SERVICES: { label: 'Servicios', icon: 'hammer-wrench', color: '#B81B52', ink: '#FFFFFF' },
  OTHER: { label: 'Otros', icon: 'shape', color: '#FFA864', ink: valley.noche },
};

/** Old posts carry a free-text category: it keeps its text and gets the neutral look. */
export const categoryLook = (category: string): CategoryLook =>
  CATEGORY_LOOKS[category as ProductCategory] ?? { ...CATEGORY_LOOKS.OTHER, label: category };

/** Shelves of the stall: a paid listing gets one to itself, the rest go in pairs. */
export const toShelves = (products: Product[]): Product[][] => {
  const shelves: Product[][] = [];
  let open: Product[] | null = null;
  for (const product of products) {
    if (product.isFeatured) {
      shelves.push([product]);
    } else if (open) {
      open.push(product);
      open = null;
    } else {
      open = [product];
      shelves.push(open);
    }
  }
  return shelves;
};
