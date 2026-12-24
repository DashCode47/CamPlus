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
// import LinearGradient from 'react-native-linear-gradient';
import { Appbar, Chip } from 'react-native-paper';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { PostStackParamList } from '../../../../navigation/types';
import { PostType } from '../../domain/entities/post.entity';
import { PostCard } from '../components/PostCard';
import { MarketplaceCard } from '../../../marketplace/presentation/components/MarketplaceCard';
import { HouseCard } from '../../../marketplace/presentation/components/HouseCard';
import { AWNING_HEIGHT, Awning } from '../../../marketplace/presentation/components/Awning';
import { CATEGORY_LOOKS, toShelves } from '../../../marketplace/utils/category-look';
import { Product, ProductCategory } from '../../../marketplace/domain/entities/product.entity';
import { usePostStore, useMarketplaceStore, useAuthStore } from '../../../../store';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { globalStyles } from '../../../../config/globalStyles';
import { colors, valley } from '../../../../config/colors';
import { LoadError } from '../../../../components/LoadError';
import { ScreenHeader, HeaderButton } from '../../../../components/ScreenHeader';
import { SegmentedControl } from '../../../../components/SegmentedControl';
import { JobsBoard } from '../../../jobs/presentation/components/JobsBoard';
import { MAX_SCALE_CONTROL, Text, TextInput } from '../../../../components/ui/Text';
import { Chip as FilterChip } from '../../../../components/ui/Chip';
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
  const insets = useSafeAreaInsets();
  const [selectedType, setSelectedType] = useState<PostType>('MARKETPLACE');
  const [searchQuery, setSearchQuery] = useState('');
  const [section, setSection] = useState<MarketSection>('products');
  const [selectedCategory, setSelectedCategory] = useState<string>(ALL_CATEGORIES);
  const [showingSaved, setShowingSaved] = useState(false);
  const navigation = useNavigation<PostScreenNavigationProp>();
  const isFocused = useIsFocused();

  const { user } = useAuthStore();
  const { posts, isLoading: postsLoading, fetchPosts } = usePostStore();
  const { products, isLoading: productsLoading, fetchProducts, productsError, favoritesError } = useMarketplaceStore();
  const favoriteProducts = useMarketplaceStore(s => s.favoriteProducts);
  const isLoadingFavorites = useMarketplaceStore(s => s.isLoadingFavorites);
  const { fetchFavoriteIds, fetchFavoriteProducts } = useMarketplaceStore.getState();

  const selectedValue = PRODUCT_CATEGORIES.find(c => c.label === selectedCategory)?.value;
  const stall = showingSaved ? valley.noche : selectedValue ? CATEGORY_LOOKS[selectedValue].color : valley.achiote;
  // Rentals are a street of houses, not a stall.
  const isStreet = section === 'housing' && !showingSaved;

  const loading = postsLoading || (showingSaved ? isLoadingFavorites : productsLoading);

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
    if (!user) return;
    if (selectedType === 'MARKETPLACE') loadProducts();
    else fetchPosts(selectedType);
  }, [selectedType, user, section, selectedCategory, showingSaved]);

  // Debounced search (saved products are filtered on the phone).
  useEffect(() => {
    if (selectedType === 'MARKETPLACE' && user && !showingSaved) {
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

  const handleRefresh = () => {
    if (selectedType === 'MARKETPLACE') loadProducts();
    else fetchPosts(selectedType);
  };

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

  const renderPostItem = ({ item }: { item: any }) => {
    return (
      <PostCard
        post={item}
        onPress={() => navigation.navigate('PostDetails', { postData: item })}
      />
    );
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
            onRefresh={handleRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
            progressViewOffset={isStreet ? 0 : AWNING_HEIGHT}
          />
        }
      />
    );
  };

  const renderPostTypeChips = () => (
    <View style={styles.chipContainer}>
      <Chip
        selected={selectedType === 'CONFESSION'}
        onPress={() => setSelectedType('CONFESSION')}
        style={styles.chip}
        icon={({ size, color }) => (
          <MaterialCommunityIcons name="message-text" size={size} color={color} />
        )}
      >
        Confessions
      </Chip>
      <Chip
        selected={selectedType === 'MARKETPLACE'}
        onPress={() => setSelectedType('MARKETPLACE')}
        style={styles.chip}
        icon={({ size, color }) => (
          <MaterialCommunityIcons name="account-group" size={size} color={color} />
        )}
      >
        Social
      </Chip>
      <Chip
        selected={selectedType === 'LOST_AND_FOUND'}
        onPress={() => setSelectedType('LOST_AND_FOUND')}
        style={styles.chip}
        icon={({ size, color }) => (
          <MaterialCommunityIcons name="school" size={size} color={color} />
        )}
      >
        Academic
      </Chip>
    </View>
  );


  if (selectedType === 'MARKETPLACE') {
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
              <FilterChip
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
  }

  return (
    <View style={styles.container}>
      <Appbar.Header style={styles.header}>
        <Appbar.Content title="Posts" titleStyle={{ color: colors.black }} />
        <Appbar.Action icon="plus" onPress={handleCreatePost} iconColor={colors.black} />
      </Appbar.Header>

      {renderPostTypeChips()}

      {loading && posts.length === 0 ? (
        <ActivityIndicator size="large" style={styles.loader} color={colors.primary} />
      ) : (
        <FlatList
          data={posts}
          renderItem={renderPostItem}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={handleRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          contentContainerStyle={{
            paddingBottom: globalStyles.getBottomSafeArea(insets) + 20,
          }}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: valley.papel },
  header: {
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
    elevation: 2,
  },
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
  chipContainer: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: colors.white,
    justifyContent: 'space-around',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  chip: {
    marginRight: 8,
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#E0E0E0',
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
  loader: {
    marginTop: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 50,
  },
});
