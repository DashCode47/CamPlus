import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  ScrollView,
  BackHandler,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { PostStackParamList } from '../../../../navigation/types';
import { MarketplaceCard } from '../../../marketplace/presentation/components/MarketplaceCard';
import { HouseCard } from '../../../marketplace/presentation/components/HouseCard';
import { AWNING_HEIGHT, Awning } from '../../../marketplace/presentation/components/Awning';
import { CATEGORY_LOOKS, toShelves } from '../../../marketplace/utils/category-look';
import { Product, ProductCategory } from '../../../marketplace/domain/entities/product.entity';
import { useMarketplaceStore, useAuthStore } from '../../../../store';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors, valley } from '../../../../config/colors';
import { LoadError } from '../../../../components/LoadError';
import { ScreenHeader, HeaderButton } from '../../../../components/ScreenHeader';
import { SegmentedControl } from '../../../../components/SegmentedControl';
import { JobsBoard } from '../../../jobs/presentation/components/JobsBoard';
import { MAX_SCALE_CONTROL, Text, TextInput } from '../../../../components/ui/Text';
import { Chip } from '../../../../components/ui/Chip';
import { EmptyState } from '../../../../components/ui/EmptyState';

type PostScreenNavigationProp = NativeStackNavigationProp<PostStackParamList, 'Feed'>;

/**
 * The Mercado tab has three sections and one personal list:
 * - "Productos": things for sale, filtered by category chips (housing left out).
 * - "Arriendos": housing only, priced per month; no chips.
 * - "Empleos": job and internship offers (JobsBoard).
 * - "Guardados": saved products, opened from the bookmark in the header.
 */
type MarketSection = 'products' | 'housing' | 'jobs';

const SECTIONS: { key: MarketSection; label: string; icon: string }[] = [
  { key: 'products', label: 'Productos', icon: 'shopping-outline' },
  { key: 'housing', label: 'Arriendos', icon: 'home-city-outline' },
  { key: 'jobs', label: 'Empleos', icon: 'briefcase-outline' },
];

const ALL_CATEGORIES = 'Todo';

// Chips of the products section. Housing has its own section.
const PRODUCT_CATEGORIES: { label: string; value?: ProductCategory }[] = [
  { label: ALL_CATEGORIES },
  ...(['BOOKS', 'TECHNOLOGY', 'UNIFORMS', 'HOME', 'SERVICES', 'OTHER'] as const).map(value => ({
    label: CATEGORY_LOOKS[value].label,
    value,
  })),
];

const PAGE = 20;
const GAP = 12;

export const PostScreen = () => {
  const { width } = useWindowDimensions();
  const [searchQuery, setSearchQuery] = useState('');
  const [section, setSection] = useState<MarketSection>('products');
  const [selectedCategory, setSelectedCategory] = useState<string>(ALL_CATEGORIES);
  const [showingSaved, setShowingSaved] = useState(false);
  const navigation = useNavigation<PostScreenNavigationProp>();
  const isFocused = useIsFocused();

  const { user } = useAuthStore();
  const { products, isLoading: productsLoading, fetchProducts, productsError, favoritesError } = useMarketplaceStore();
  const favoriteProducts = useMarketplaceStore(s => s.favoriteProducts);
  const isLoadingFavorites = useMarketplaceStore(s => s.isLoadingFavorites);
  const { fetchFavoriteIds, fetchFavoriteProducts } = useMarketplaceStore.getState();

  const selectedValue = PRODUCT_CATEGORIES.find(c => c.label === selectedCategory)?.value;
  const stall = showingSaved ? valley.noche : selectedValue ? CATEGORY_LOOKS[selectedValue].color : valley.achiote;
  // Rentals are a street of houses, not a stall.
  const isStreet = section === 'housing' && !showingSaved;

  const loading = showingSaved ? isLoadingFavorites : productsLoading;

  // Saved products are few, so the search box filters them on the phone.
  const visibleProducts = showingSaved
    ? favoriteProducts.filter(p => {
        const q = searchQuery.trim().toLowerCase();
        return !q || p.title.toLowerCase().includes(q) || (p.description ?? '').toLowerCase().includes(q);
      })
    // One just published or edited may belong to another section or category.
    : products.filter(p => (p.category === 'HOUSING') === isStreet && (isStreet || !selectedValue || p.category === selectedValue));

  const loadProducts = () => {
    if (showingSaved) {
      fetchFavoriteProducts();
      return;
    }
    if (section === 'jobs') {return;} // JobsBoard loads its own list
    const search = searchQuery.trim() || undefined;
    if (section === 'housing') {
      fetchProducts({ category: 'HOUSING', search });
    } else {
      const category = PRODUCT_CATEGORIES.find(c => c.label === selectedCategory)?.value;
      fetchProducts(category ? { category, search } : { excludeCategory: 'HOUSING', search });
    }
  };

  useEffect(() => {
    if (user) fetchFavoriteIds();
  }, [user]);

  useEffect(() => {
    if (user) loadProducts();
  }, [user, section, selectedCategory, showingSaved]);

  // Debounced search (saved products are filtered on the phone).
  useEffect(() => {
    if (user && !showingSaved) {
      const timer = setTimeout(loadProducts, 300);
      return () => clearTimeout(timer);
    }
  }, [searchQuery]);

  // Android back closes "Guardados" instead of leaving the tab.
  useEffect(() => {
    if (!showingSaved) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      closeSaved();
      return true;
    });
    return () => sub.remove();
  }, [showingSaved]);

  const changeSection = (next: MarketSection) => {
    if (next === section) return;
    setSection(next);
    setSelectedCategory(ALL_CATEGORIES);
  };

  const openSaved = () => {
    setSearchQuery('');
    setShowingSaved(true);
  };

  const closeSaved = () => {
    setSearchQuery('');
    setShowingSaved(false);
  };

  const handleCreatePost = () => {
    navigation.navigate('CreatePost', section === 'housing' ? { category: 'HOUSING' } : undefined);
  };

  const renderMarketplaceGrid = () => {
    if (loading && visibleProducts.length === 0) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      );
    }

    const loadFailed = showingSaved ? !!favoritesError && favoriteProducts.length === 0 : !!productsError;
    if (loadFailed && visibleProducts.length === 0) {
      return <LoadError what={showingSaved ? 'tus guardados' : section === 'housing' ? 'los arriendos' : 'los productos'} onRetry={loadProducts} />;
    }

    if (visibleProducts.length === 0) {
      return (
        <EmptyState
          icon={showingSaved ? 'bookmark-outline' : section === 'housing' ? 'home-city-outline' : 'package-variant'}
          title={
            searchQuery.trim()
              ? showingSaved ? 'Ningún guardado coincide con tu búsqueda' : 'Nada coincide con tu búsqueda'
              : showingSaved
                ? 'Aún no guardas nada'
                : section === 'housing' ? 'Todavía no hay arriendos publicados' : 'No hay productos disponibles'
          }
          text={showingSaved && !searchQuery.trim() ? 'Toca el marcador en un anuncio para guardarlo aquí.' : undefined}
        />
      );
    }

    const openProduct = (product: Product) => navigation.navigate('PostDetails', { productData: product });
    const full = width - PAGE * 2;
    const half = (full - GAP) / 2;

    return (
      <FlatList
        data={isStreet ? visibleProducts.map(p => [p]) : toShelves(visibleProducts)}
        keyExtractor={shelf => shelf[0].id}
        renderItem={({ item: shelf }) => (
          <View style={styles.shelf}>
            {shelf.map(product =>
              isStreet ? (
                <HouseCard key={product.id} product={product} width={full} onPress={() => openProduct(product)} />
              ) : (
                <MarketplaceCard
                  key={product.id}
                  product={product}
                  width={product.isFeatured ? full : half}
                  onPress={() => openProduct(product)}
                />
              ),
            )}
          </View>
        )}
        contentContainerStyle={[styles.goods, !isStreet && styles.underAwning, isStreet && styles.street]}
        showsVerticalScrollIndicator={false}
        style={styles.flatListStyle}
        refreshControl={
          <RefreshControl
            // iOS leaves the spinner on if the list reloads while another screen covers it.
            refreshing={loading && isFocused}
            onRefresh={loadProducts}
            colors={[colors.primary]}
            tintColor={colors.primary}
            progressViewOffset={isStreet ? 0 : AWNING_HEIGHT}
          />
        }
      />
    );
  };

  const placeholder = showingSaved
    ? 'Buscar en guardados...'
    : section === 'housing'
      ? 'Buscar arriendos...'
      : 'Buscar productos...';

  return (
    <View style={styles.container}>
      {showingSaved ? (
        <ScreenHeader title="Guardados" onBack={closeSaved} />
      ) : (
        <ScreenHeader
          title="Mercado"
          left={
            section !== 'jobs' ? (
              <HeaderButton icon="bookmark-outline" onPress={openSaved} accessibilityLabel="Guardados" />
            ) : null
          }
          right={
            section !== 'jobs' ? (
              <HeaderButton
                icon="plus"
                onPress={handleCreatePost}
                accessibilityLabel={section === 'housing' ? 'Publicar arriendo' : 'Publicar producto'}
              />
            ) : null
          }
        />
      )}

      {/* Sections: productos, arriendos, empleos */}
      {!showingSaved && (
        <SegmentedControl
          style={styles.segments}
          value={section}
          onChange={changeSection}
          segments={SECTIONS}
        />
      )}

      {section === 'jobs' && !showingSaved ? (
        <JobsBoard />
      ) : (
      <>
      <View style={styles.marketplaceHeader}>
        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <MaterialCommunityIcons
              name="magnify"
              size={20}
              color={colors.textMuted}
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              placeholder={placeholder}
              placeholderTextColor={colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
          {!showingSaved ? (
            <TouchableOpacity
              style={styles.mineButton}
              onPress={() => navigation.navigate('MyListings')}
              accessibilityRole="button"
              accessibilityLabel="Mis publicaciones"
              activeOpacity={0.8}>
              <MaterialCommunityIcons name="tag-outline" size={18} color={colors.primary} />
              <Text style={styles.mineText} maxFontSizeMultiplier={MAX_SCALE_CONTROL}>Mis anuncios</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Category filters: products section only */}
      {!showingSaved && section === 'products' && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.categoryChipsScrollView}
          contentContainerStyle={styles.categoryChipsContainer}>
          {PRODUCT_CATEGORIES.map(cat => (
            <Chip
              key={cat.label}
              label={cat.label}
              selected={selectedCategory === cat.label}
              onPress={() => setSelectedCategory(cat.label)}
              color={cat.value ? CATEGORY_LOOKS[cat.value].color : valley.achiote}
              ink={cat.value ? CATEGORY_LOOKS[cat.value].ink : valley.noche}
            />
          ))}
        </ScrollView>
      )}

      {!showingSaved && section === 'housing' && (
        <Text style={styles.sectionNote}>Cuartos y departamentos, con precio por mes</Text>
      )}

      <View style={[styles.flatListStyle, !isStreet && visibleProducts.length === 0 && styles.emptyStall]}>
        {renderMarketplaceGrid()}
        {isStreet ? null : <Awning color={stall} />}
      </View>
      </>
      )}

    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: valley.papel },
  marketplaceHeader: { paddingHorizontal: 20, paddingBottom: 10 },
  searchContainer: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 6,
    paddingHorizontal: 14,
    height: 46,
  },
  mineButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 6,
    borderTopRightRadius: 22,
    backgroundColor: colors.white,
  },
  mineText: { fontSize: 14, fontWeight: '700', color: valley.selva },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    alignSelf: 'stretch',
    color: valley.tinta,
    paddingVertical: 0,
  },
  segments: {
    marginHorizontal: 20,
    marginTop: 4,
    marginBottom: 12,
  },
  // Lighter than the sections above: these only filter inside a section.
  categoryChipsContainer: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 8,
    alignItems: 'center',
  },
  sectionNote: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },
  categoryChipsScrollView: {
    flexGrow: 0,
    flexShrink: 0,
  },
  flatListStyle: {
    flex: 1,
  },
  emptyStall: { paddingTop: AWNING_HEIGHT },
  shelf: { flexDirection: 'row', gap: GAP },
  underAwning: { paddingTop: AWNING_HEIGHT + 16 },
  street: { gap: 26 },
  goods: { paddingHorizontal: PAGE, paddingTop: 4, paddingBottom: 32, gap: GAP },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 50,
  },
});
