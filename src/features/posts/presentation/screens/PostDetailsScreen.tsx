import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Image,
  Dimensions,
  TouchableOpacity,
  Linking,
  Share,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { PostStackParamList } from '../../../../navigation/types';
import { Post } from '../../domain/entities/post.entity';
import { Product } from '../../../marketplace/domain/entities/product.entity';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ReportLink } from '../../../reports/presentation/components/ReportLink';
import { BlockLink } from '../../../blocks/presentation/components/BlockLink';
import { colors, valley } from '../../../../config/colors';
import { useHideNavbar } from '../../../../hooks/useHideNavbar';
import Carousel, { ICarouselInstance } from 'react-native-reanimated-carousel';
import { formatListingPrice, openWhatsApp, isPhoneNumber } from '../../../../core/utils/monetization';
import { analytics } from '../../../../services/analytics.service';
import { useAuthStore, useMarketplaceStore } from '../../../../store';
import { FormattedText } from '../../../../components/FormattedText';
import { stripChatFormatting } from '../../../../core/utils/chat-format';
import { categoryLook } from '../../../marketplace/utils/category-look';
import { PriceTag } from '../../../marketplace/presentation/components/PriceTag';
import { tick } from '../../../../core/utils/haptics';
import { shareLink } from '../../../../services/deep-links';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { Button } from '../../../../components/ui/Button';
import { Text } from '../../../../components/ui/Text';
import { showDialog } from '../../../../components/Dialog';

type PostDetailsScreenNavigationProp = NativeStackNavigationProp<PostStackParamList, 'PostDetails'>;
type PostDetailsScreenRouteProp = RouteProp<PostStackParamList, 'PostDetails'>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const HERO_HEIGHT = 400;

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
      showDialog('No se pudo guardar', 'Revisa tu conexión e inténtalo de nuevo.'),
    );
  };

  if (!data) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Anuncio" onBack={() => navigation.goBack()} />
        <EmptyState
          icon="tag-off-outline"
          title="Este anuncio ya no está disponible"
          text="Puede que lo hayan quitado o que no tengas conexión."
          action={{ label: 'Volver', onPress: () => navigation.goBack() }}
        />
      </View>
    );
  }

  // Get display data based on type
  const getDisplayData = () => {
    if (isProduct && productData) {
      return {
        title: productData.title,
        price: formatListingPrice(productData.price, productData.category === 'HOUSING'),
        category: categoryLook(productData.category).label,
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
  const look = categoryLook(productData?.category ?? displayData.category);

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
        showDialog('Contacto', displayData.contact);
      }
    } else {
      showDialog('Contactar', 'Información de contacto no disponible');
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
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}
        showsVerticalScrollIndicator={false}
        bounces={false}>
        <View style={[styles.hero, { backgroundColor: look.color }]}>
          {images.length > 0 ? (
            <Carousel
              ref={carouselRef}
              loop={false}
              width={SCREEN_WIDTH}
              height={HERO_HEIGHT}
              data={images}
              renderItem={({ item }) => (
                <Image source={{ uri: item }} style={styles.photo} resizeMode="cover" />
              )}
              onSnapToItem={handleSnapToItem}
              enabled={images.length > 1}
              defaultIndex={0}
            />
          ) : (
            <MaterialCommunityIcons name={look.icon} size={340} color={look.ink} style={styles.heroIcon} />
          )}
          {images.length > 1 && (
            <View style={styles.dots} accessible accessibilityLabel={`Foto ${activeIndex + 1} de ${images.length}`}>
              {images.map((_, i) => (
                <View key={i} style={[styles.dot, i === activeIndex && styles.dotActive]} />
              ))}
            </View>
          )}
        </View>

        {/* The price hangs between the picture and the band, as on the stall. */}
        <View style={[styles.band, { backgroundColor: look.color }]}>
          {displayData.price ? <PriceTag price={displayData.price} size="large" style={styles.price} /> : null}
          <Text style={[styles.title, { color: look.ink }]} accessibilityRole="header">{displayData.title}</Text>
          <Text style={[styles.bandText, { color: look.ink }]}>
            {[displayData.category, displayData.createdAt ? `publicado el ${formatDate(displayData.createdAt)}` : null]
              .filter(Boolean)
              .join(', ')}
          </Text>
        </View>

        <View style={styles.content}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Descripción</Text>
            <FormattedText style={styles.description}>{displayData.description ?? ''}</FormattedText>
          </View>

          {displayData.contact ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Contacto</Text>
              <Text style={styles.contactText} selectable>{displayData.contact}</Text>
            </View>
          ) : null}

          {/* The product's author, from their profile. */}
          {seller && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Quién vende</Text>
              <View style={styles.seller}>
                {seller.avatarUrl ? (
                  <Image source={{ uri: seller.avatarUrl }} style={styles.sellerPhoto} />
                ) : (
                  <View style={[styles.sellerPhoto, styles.sellerEmpty]}>
                    <Text style={styles.sellerInitial}>{(seller.name || '?').trim().charAt(0).toUpperCase()}</Text>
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
          )}
          {productData && !isOwnProduct && (
            <View>
              <ReportLink target="PRODUCT" id={productData.id} />
              <BlockLink person={{ id: productData.authorId, name: seller?.name }} onBlocked={navigation.goBack} />
            </View>
          )}
        </View>
      </ScrollView>

      {/* Outside the scroll, so there is always a way back. */}
      <View style={[styles.topRow, { top: insets.top + 12 }]} pointerEvents="box-none">
        <TouchableOpacity
          style={styles.topButton}
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Volver">
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.white} />
        </TouchableOpacity>
        <View style={styles.topRight}>
          <TouchableOpacity style={styles.topButton} onPress={handleShare} accessibilityRole="button" accessibilityLabel="Compartir">
            <MaterialCommunityIcons name="share-variant" size={20} color={colors.white} />
          </TouchableOpacity>
          {isProduct ? (
            <TouchableOpacity
              style={[styles.topButton, isBookmarked && styles.topButtonSaved]}
              onPress={() => { tick(); handleToggleSave(); }}
              accessibilityRole="button"
              accessibilityLabel={isBookmarked ? 'Quitar de guardados' : 'Guardar'}>
              <MaterialCommunityIcons
                name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
                size={22}
                color={isBookmarked ? valley.noche : colors.white}
              />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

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
          <Button
            label="Contactar vendedor"
            icon={isPhoneNumber(displayData.contact) ? 'whatsapp' : 'message-text'}
            onPress={handleContact}
          />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: valley.papel,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  hero: { height: HERO_HEIGHT, overflow: 'hidden' },
  heroIcon: { position: 'absolute', right: -50, bottom: -30 },
  photo: { width: '100%', height: '100%' },
  dots: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopLeftRadius: 20,
    backgroundColor: valley.tinta,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.45)' },
  dotActive: { width: 20, backgroundColor: valley.maiz },
  topRow: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' },
  topRight: { flexDirection: 'row', gap: 10 },
  topButton: {
    width: 44,
    height: 44,
    borderRadius: 6,
    borderTopRightRadius: 22,
    backgroundColor: valley.tinta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topButtonSaved: { backgroundColor: valley.maiz },
  band: { paddingHorizontal: 22, paddingBottom: 26, borderBottomRightRadius: 64 },
  price: { marginTop: -34, marginBottom: 16 },
  title: { fontSize: 32, lineHeight: 33, fontWeight: '800', letterSpacing: -0.5, paddingTop: 4 },
  bandText: { fontSize: 15, fontWeight: '600', marginTop: 10, marginRight: 24 },
  content: { padding: 22, gap: 26 },
  section: { gap: 10 },
  sectionTitle: { fontSize: 22, fontWeight: '800', color: valley.tinta },
  description: { fontSize: 16, lineHeight: 24, color: '#33413A' },
  contactText: { fontSize: 18, fontWeight: '700', color: valley.selva },
  seller: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingRight: 22,
    backgroundColor: colors.white,
    borderRadius: 4,
    borderTopRightRadius: 34,
    overflow: 'hidden',
  },
  sellerPhoto: { width: 76, height: 76 },
  sellerEmpty: { backgroundColor: valley.maiz, alignItems: 'center', justifyContent: 'center' },
  sellerInitial: { fontSize: 34, fontWeight: '800', color: valley.noche },
  sellerInfo: { flex: 1, paddingVertical: 10 },
  sellerName: { fontSize: 16, fontWeight: '700', color: valley.tinta },
  sellerCareer: { fontSize: 14, color: '#4C5A53', marginTop: 2 },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 14,
    backgroundColor: colors.white,
  },
  ownActions: { flexDirection: 'row', gap: 12 },
  ownAction: { flex: 1, paddingHorizontal: 10 },
});
