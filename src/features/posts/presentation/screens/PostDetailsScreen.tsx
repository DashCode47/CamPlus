import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Image,
  Dimensions,
  TouchableOpacity,
  Linking,
  Alert,
  Share,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { PostStackParamList } from '../../../../navigation/types';
import { Post } from '../../domain/entities/post.entity';
import { Product } from '../../../marketplace/domain/entities/product.entity';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ReportLink } from '../../../reports/presentation/components/ReportLink';
import { colors } from '../../../../config/colors';
import { useHideNavbar } from '../../../../hooks/useHideNavbar';
import Carousel, { ICarouselInstance } from 'react-native-reanimated-carousel';
import { formatListingPrice, openWhatsApp, isPhoneNumber } from '../../../../core/utils/monetization';
import { analytics } from '../../../../services/analytics.service';
import { useAuthStore, useMarketplaceStore } from '../../../../store';
import { FormattedText } from '../../../../components/FormattedText';
import { stripChatFormatting } from '../../../../core/utils/chat-format';
import { shareLink } from '../../../../services/deep-links';
import { Button } from '../../../../components/ui/Button';
import { Text } from '../../../../components/ui/Text';

type PostDetailsScreenNavigationProp = NativeStackNavigationProp<PostStackParamList, 'PostDetails'>;
type PostDetailsScreenRouteProp = RouteProp<PostStackParamList, 'PostDetails'>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Helper to format price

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

/**
 * Opens with the product itself (from a list) or with only its id (shared
 * link); in that case it loads the product first.
 */
export const PostDetailsScreen = () => {
  const route = useRoute<PostDetailsScreenRouteProp>();
  const { postData, productData, productId } = route.params ?? {};
  const fetchProductById = useMarketplaceStore(s => s.fetchProductById);
  const [loaded, setLoaded] = useState<Product | null | undefined>(productData);

  useEffect(() => {
    if (productData || postData || !productId) return;
    let alive = true;
    setLoaded(undefined);
    fetchProductById(productId).then(p => {
      // A product the seller took down is "not found" for everyone else.
      if (alive) setLoaded(p && p.isActive !== false ? p : null);
    });
    return () => { alive = false; };
  }, [productId, productData, postData, fetchProductById]);

  if (!productData && !postData && productId && loaded === undefined) {
    return (
      <View style={[styles.container, styles.errorContainer]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return <PostDetailsView postData={postData} productData={productData ?? loaded ?? undefined} />;
};

const PostDetailsView = ({ postData, productData: opened }: { postData?: Post; productData?: Product }) => {
  // The author's copy changes when they edit it from here.
  const own = useMarketplaceStore(s => (opened ? s.myProducts.find(p => p.id === opened.id) : undefined));
  const productData = own ?? opened;
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<PostDetailsScreenNavigationProp>();
  const [activeIndex, setActiveIndex] = useState(0);
  const user = useAuthStore(s => s.user);
  const favoriteIds = useMarketplaceStore(s => s.favoriteIds);
  const toggleFavorite = useMarketplaceStore(s => s.toggleFavorite);
  const carouselRef = useRef<ICarouselInstance>(null);

  useHideNavbar(true);

  // Determine if we're showing a Product or a Post
  const isProduct = !!productData;
  const data = productData || postData;
  // Only marketplace products can be saved (old posts have no table behind them).
  const isBookmarked = !!productData && favoriteIds.includes(productData.id);
  const seller = productData?.author;
  const isOwnProduct = !!productData && !!user && productData.authorId === user.id;

  const handleToggleSave = () => {
    if (!productData) return;
    toggleFavorite(productData).catch(() =>
      Alert.alert('No se pudo guardar', 'Revisa tu conexión e inténtalo de nuevo.'),
    );
  };

  if (!data) {
    return (
      <View style={styles.container}>
        <View style={styles.errorContainer}>
          <MaterialCommunityIcons name="alert" size={48} color={colors.primary} />
          <Text style={styles.errorText}>Este anuncio ya no está disponible</Text>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.errorBack}>
            <Text style={styles.errorBackText}>Volver</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Get display data based on type
  const getDisplayData = () => {
    if (isProduct && productData) {
      return {
        title: productData.title,
        price: formatListingPrice(productData.price, productData.category === 'HOUSING'),
        category: getCategoryLabel(productData.category),
        description: productData.description,
        imageUrl: productData.imageUrl,
        imageUrls: productData.imageUrls?.length ? productData.imageUrls : (productData.imageUrl ? [productData.imageUrl] : []),
        contact: productData.contact,
        createdAt: productData.createdAt,
      };
    } else if (postData) {
      // Parse old Post format
      const content = postData.content || '';
      const lines = content.split('\n');

      let price = '';
      let category = 'General';
      let description = '';

      lines.forEach((line) => {
        const trimmedLine = line.trim();
        if (trimmedLine.startsWith('Precio:')) {
          const priceMatch = trimmedLine.match(/Precio:\s*(.+)/);
          if (priceMatch) price = priceMatch[1].trim();
        } else if (trimmedLine.startsWith('Categoría:')) {
          const match = trimmedLine.match(/Categoría:\s*(.+)/);
          if (match) category = match[1].trim();
        } else if (trimmedLine && !trimmedLine.startsWith('Precio:') && !trimmedLine.startsWith('Categoría:') && !trimmedLine.startsWith('Contacto:')) {
          description += (description ? ' ' : '') + trimmedLine;
        }
      });

      if (!description.trim()) {
        description = content;
      }

      return {
        title: postData.title || 'Producto',
        price,
        category,
        description,
        imageUrl: postData.imageUrl,
        imageUrls: postData.imageUrl ? [postData.imageUrl] : [],
        contact: null,
        createdAt: postData.createdAt,
      };
    }
    return null;
  };

  const displayData = getDisplayData();
  if (!displayData) return null;

  const images = displayData.imageUrls ?? [];

  const handleSnapToItem = (index: number) => {
    setActiveIndex(index);
  };

  const handleContact = () => {
    if (displayData.contact) {
      if (productData?.id) analytics.trackContact('PRODUCT', productData.id);
      // Phone numbers open WhatsApp (how students actually talk); fall back to the dialer.
      if (isPhoneNumber(displayData.contact)) {
        const message = `Hola, vi tu anuncio "${displayData.title ?? ''}" en CamPlus. ¿Sigue disponible?`;
        openWhatsApp(displayData.contact, message).catch(() =>
          Linking.openURL(`tel:${displayData.contact}`),
        );
      } else {
        // Show contact info in alert
        Alert.alert('Contacto', displayData.contact);
      }
    } else {
      Alert.alert('Contactar', 'Información de contacto no disponible');
    }
  };

  // Text someone can act on plus a link that opens the product in CamPlus
  // (or the store, if they do not have the app yet).
  const handleShare = () => {
    // Shared text goes to any app, so drop the *bold*/_italic_ marks.
    const summary = stripChatFormatting(displayData.description ?? '').split('\n').map(l => l.trim()).find(Boolean);
    const lines = [
      [displayData.title, displayData.price].filter(Boolean).join(' · '),
      summary && summary !== displayData.title ? summary : null,
    ].filter(Boolean);
    if (productData?.id) {
      shareLink({ kind: 'product', id: productData.id }, lines.join('\n'));
    } else {
      Share.share({ message: [...lines, 'Míralo en el Marketplace de CamPlus.'].join('\n') }).catch(() => {});
    }
  };

  // Format date
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('es-ES', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return '';
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Volver">
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.black} />
        </TouchableOpacity>
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.notificationButton}
            onPress={handleShare}
            accessibilityLabel="Compartir">
            <MaterialCommunityIcons name="share-variant" size={20} color={colors.white} />
          </TouchableOpacity>
          {isProduct && <TouchableOpacity
            style={styles.bookmarkButton}
            onPress={handleToggleSave}
            accessibilityLabel={isBookmarked ? 'Quitar de guardados' : 'Guardar'}>
            <MaterialCommunityIcons
              name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
              size={20}
              color={colors.white}
            />
          </TouchableOpacity>}
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}>

        {/* Image Section */}
        <View style={styles.imageSection}>
          {images.length > 0 ? (
            <Carousel
              ref={carouselRef}
              loop={false}
              width={SCREEN_WIDTH}
              height={320}
              data={images}
              renderItem={({ item }) => (
                <Image source={{ uri: item }} style={styles.productImage} resizeMode="cover" />
              )}
              onSnapToItem={handleSnapToItem}
              enabled={images.length > 1}
              defaultIndex={0}
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <MaterialCommunityIcons name="image-off" size={64} color={colors.textMuted} />
            </View>
          )}
          {images.length > 1 && (
            <View style={styles.dotsContainer}>
              {images.map((_, i) => (
                <View
                  key={i}
                  style={[styles.dot, i === activeIndex && styles.dotActive]}
                />
              ))}
            </View>
          )}
        </View>

        {/* Product Info */}
        <View style={styles.contentSection}>
          {/* Category Badge */}
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryBadgeText}>{displayData.category}</Text>
          </View>

          {/* Title */}
          <View style={styles.titleSection}>
            <Text style={styles.productTitle}>{displayData.title}</Text>
          </View>

          {/* Price */}
          {displayData.price && (
            <View style={styles.priceSection}>
              <Text style={styles.priceText}>{displayData.price}</Text>
            </View>
          )}

          {/* Published Date */}
          {displayData.createdAt && (
            <View style={styles.dateSection}>
              <MaterialCommunityIcons name="calendar" size={16} color="#666" />
              <Text style={styles.dateText}>Publicado el {formatDate(displayData.createdAt)}</Text>
            </View>
          )}

          {/* Divider */}
          <View style={styles.divider} />

          {/* Description */}
          <View style={styles.descriptionSection}>
            <Text style={styles.descriptionTitle}>Descripción</Text>
            <FormattedText style={styles.descriptionText}>{displayData.description ?? ''}</FormattedText>
          </View>

          {/* Contact Info */}
          {displayData.contact && (
            <>
              <View style={styles.divider} />
              <View style={styles.contactInfoSection}>
                <Text style={styles.contactInfoTitle}>Información de contacto</Text>
                <View style={styles.contactInfoRow}>
                  <MaterialCommunityIcons name="phone" size={20} color={colors.primary} />
                  <Text style={styles.contactInfoText}>{displayData.contact}</Text>
                </View>
              </View>
            </>
          )}

          {/* Divider */}
          <View style={styles.divider} />

          {/* Seller Info: the product's author, from their profile. */}
          {seller && (
            <View style={styles.sellerSection}>
              <Text style={styles.sellerSectionTitle}>Información del vendedor</Text>
              <View style={styles.sellerCard}>
                <View style={styles.sellerLeft}>
                  {seller.avatarUrl ? (
                    <Image source={{ uri: seller.avatarUrl }} style={styles.sellerAvatar} />
                  ) : (
                    <View style={styles.sellerAvatarPlaceholder}>
                      <Text style={styles.sellerInitial}>
                        {(seller.name || '?').trim().charAt(0).toUpperCase()}
                      </Text>
                    </View>
                  )}
                  <View style={styles.sellerInfo}>
                    <Text style={styles.sellerName}>
                      {isOwnProduct ? `${seller.name || 'Tú'} (tú)` : seller.name || 'Estudiante'}
                    </Text>
                    <Text style={styles.sellerCareer}>{seller.career || 'Estudiante'}</Text>
                  </View>
                </View>
              </View>
            </View>
          )}
          {productData && !isOwnProduct && <ReportLink target="PRODUCT" id={productData.id} />}
        </View>
      </ScrollView>

      {/* Footer with Contact Button */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        {isOwnProduct && productData ? (
          <View style={styles.ownActions}>
            <Button
              label="Mis publicaciones"
              variant="secondary"
              onPress={() => navigation.navigate('MyListings')}
              style={styles.ownAction}
            />
            {productData.isActive ? (
              <Button
                label="Editar"
                icon="pencil-outline"
                onPress={() => navigation.navigate('CreatePost', { product: productData })}
                style={styles.ownAction}
              />
            ) : null}
          </View>
        ) : (
          <TouchableOpacity
            style={styles.contactButton}
            accessibilityRole="button"
            onPress={handleContact}>
            <MaterialCommunityIcons name="message-text" size={20} color={colors.white} style={{ marginRight: 8 }} />
            <Text style={styles.contactButtonText}>Contactar vendedor</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  errorText: {
    fontSize: 16,
    color: colors.black,
  },
  errorBack: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: colors.primary,
  },
  errorBackText: {
    color: colors.white,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.white,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 20,
  },
  headerRight: {
    flexDirection: 'row',
    gap: 12,
  },
  notificationButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bookmarkButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  imageSection: {
    position: 'relative',
    height: 320,
    width: '100%',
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
  dotsContainer: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  dotActive: {
    backgroundColor: colors.white,
    width: 20,
    borderRadius: 4,
  },
  contentSection: {
    padding: 16,
    gap: 16,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  categoryBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.white,
  },
  titleSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  productTitle: {
    flex: 1,
    fontSize: 24,
    fontWeight: '700',
    color: '#131413',
    lineHeight: 28,
  },
  priceSection: {
    marginTop: 4,
  },
  priceText: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.primary,
  },
  dateSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateText: {
    fontSize: 14,
    color: '#666',
  },
  descriptionSection: {
    gap: 8,
  },
  descriptionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#131413',
  },
  descriptionText: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
  },
  contactInfoSection: {
    gap: 12,
  },
  contactInfoTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#131413',
  },
  contactInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  contactInfoText: {
    fontSize: 16,
    color: colors.primary,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginVertical: 8,
  },
  sellerSection: {
    gap: 12,
  },
  sellerSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#131413',
  },
  sellerCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sellerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  sellerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  sellerAvatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#D9D9D9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sellerInitial: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primary,
  },
  sellerInfo: {
    flex: 1,
  },
  sellerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#131413',
    marginBottom: 4,
  },
  sellerCareer: {
    fontSize: 14,
    color: '#666',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 16,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  ownActions: { flexDirection: 'row', gap: 12 },
  ownAction: { flex: 1, paddingHorizontal: 10 },
  contactButton: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.white,
  },
});
