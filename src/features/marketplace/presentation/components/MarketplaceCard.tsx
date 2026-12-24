import React from 'react';
import { StyleSheet, TouchableOpacity, Image, View, Dimensions, Alert } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Product } from '../../domain/entities/product.entity';
import { colors } from '../../../../config/colors';
import { formatListingPrice, openWhatsApp } from '../../../../core/utils/monetization';
import { analytics } from '../../../../services/analytics.service';
import { useMarketplaceStore } from '../store/marketplace.store';
import { Text } from '../../../../components/ui/Text';
import { cardSummary } from '../../../../core/utils/a11y';

interface MarketplaceCardProps {
  product: Product;
  onPress: () => void;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = (SCREEN_WIDTH - 48) / 2;

// Ecuador uses US dollars
const formatPrice = (price: number, category: string) =>
  formatListingPrice(price, category === 'HOUSING');

// Helper to get category label
const getCategoryLabel = (category: string) => {
  const categoryMap: { [key: string]: string } = {
    'BOOKS': 'Libros',
    'UNIFORMS': 'Uniformes',
    'TECHNOLOGY': 'Tecnología',
    'HOME': 'Hogar',
    'HOUSING': 'Arriendo',
    'SERVICES': 'Servicios',
    'OTHER': 'Otros',
  };
  return categoryMap[category] || category;
};

export const MarketplaceCard = ({ product, onPress }: MarketplaceCardProps) => {
  const isSaved = useMarketplaceStore(s => s.favoriteIds.includes(product.id));
  const toggleFavorite = useMarketplaceStore(s => s.toggleFavorite);

  const handleToggleSave = () => {
    toggleFavorite(product).catch(() =>
      Alert.alert('No se pudo guardar', 'Revisa tu conexión e inténtalo de nuevo.'),
    );
  };

  React.useEffect(() => {
    analytics.trackImpression('PRODUCT', product.id);
  }, [product.id]);

  const handlePress = () => {
    analytics.trackClick('PRODUCT', product.id);
    onPress();
  };

  const handleContact = async () => {
    analytics.trackContact('PRODUCT', product.id);
    const opened = product.contact
      ? await openWhatsApp(product.contact, `Hola, vi tu anuncio "${product.title}" en CamPlus. ¿Sigue disponible?`).catch(() => false)
      : false;
    if (!opened) {
      Alert.alert('Contactar', product.contact || 'Información de contacto no disponible');
    }
  };

  return (
    <TouchableOpacity
      style={[styles.card, product.isFeatured && styles.cardFeatured]}
      onPress={handlePress}
      accessible={false}
      activeOpacity={0.8}>
      {/* Product Image */}
      <View style={styles.imageContainer}>
        {product.imageUrl ? (
          <Image source={{ uri: product.imageUrl }} style={styles.productImage} resizeMode="cover" />
        ) : (
          <View style={styles.imagePlaceholder}>
            <MaterialCommunityIcons name="image" size={40} color="#D9D9D9" />
          </View>
        )}
        {/* Category Badge */}
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryBadgeText}>{getCategoryLabel(product.category)}</Text>
        </View>
        {/* Save (same list as the detail's bookmark and the "Guardados" filter) */}
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleToggleSave}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel={`${isSaved ? 'Quitar de guardados' : 'Guardar'}: ${product.title}`}>
          <MaterialCommunityIcons
            name={isSaved ? 'bookmark' : 'bookmark-outline'}
            size={18}
            color={isSaved ? colors.primary : colors.primaryDark}
          />
        </TouchableOpacity>
        {product.isFeatured && (
          <View style={styles.featuredBadge}>
            <MaterialCommunityIcons name="star" size={10} color={colors.primaryDark} />
            <Text style={styles.featuredBadgeText}>Destacado</Text>
          </View>
        )}
      </View>

      {/* Product Info */}
      <View style={styles.productInfo}>
        <View
          style={styles.summary}
          {...cardSummary(`${product.title}, ${formatPrice(product.price, product.category)}, ${getCategoryLabel(product.category)}`, handlePress)}>
          <Text style={styles.productName} numberOfLines={1}>
            {product.title}
          </Text>
          <Text style={styles.priceText}>{formatPrice(product.price, product.category)}</Text>
        </View>

        {/* Profile Picture and Contact Button */}
        <View style={styles.footer}>
          <View style={styles.profileContainer}>
            {product.author?.avatarUrl ? (
              <Image source={{ uri: product.author.avatarUrl }} style={styles.profileImage} />
            ) : (
              <View style={styles.profileImagePlaceholder}>
                <MaterialCommunityIcons name="account" size={12} color="#666" />
              </View>
            )}
          </View>
          <TouchableOpacity
            style={styles.contactButton}
            hitSlop={{ top: 6, bottom: 6 }}
            accessibilityRole="button"
            accessibilityLabel={`Contactar por ${product.title}`}
            onPress={(e) => {
              e.stopPropagation();
              handleContact();
            }}>
            <Text style={styles.contactButtonText}>Contactar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    backgroundColor: colors.white,
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardFeatured: {
    borderWidth: 2,
    borderColor: colors.accent,
  },
  featuredBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: colors.accent,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  featuredBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  saveButton: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageContainer: {
    width: '100%',
    height: CARD_WIDTH * 0.75,
    backgroundColor: '#F5F5F5',
    position: 'relative',
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  categoryBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.white,
  },
  productInfo: {
    padding: 12,
    gap: 8,
  },
  summary: { gap: 4 },
  productName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  priceText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  profileContainer: {
    width: 24,
    height: 24,
  },
  profileImage: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  profileImagePlaceholder: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#D9D9D9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  contactButton: {
    flex: 1,
    marginLeft: 8,
    backgroundColor: colors.primary,
    borderRadius: 8,
    minHeight: 34,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.white,
  },
});
