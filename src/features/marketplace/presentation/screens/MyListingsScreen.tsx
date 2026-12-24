import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Image, RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors, valley } from '../../../../config/colors';
import { useHideNavbar } from '../../../../hooks/useHideNavbar';
import { PostStackParamList } from '../../../../navigation/types';
import { LoadError } from '../../../../components/LoadError';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { SegmentedControl } from '../../../../components/SegmentedControl';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { Text } from '../../../../components/ui/Text';
import { formatListingPrice } from '../../../../core/utils/monetization';
import { Event } from '../../../events/domain/entities/event.entity';
import { useEventStore } from '../../../events/presentation/store/event.store';
import { Product } from '../../domain/entities/product.entity';
import { ProductChanges } from '../../domain/repositories/product.repository';
import { categoryLook } from '../../utils/category-look';
import { ListingStatus, RENEW_WINDOW_DAYS, daysLeft, listingStatus, renewedUntil } from '../../utils/listing-status';
import { useMarketplaceStore } from '../store/marketplace.store';
import { showDialog } from '../../../../components/Dialog';

type Navigation = NativeStackNavigationProp<PostStackParamList, 'MyListings'>;

const STATUS_COLOR: Record<ListingStatus, string> = {
  active: colors.primary,
  sold: colors.textSecondary,
  expired: '#B45309',
  removed: '#B42318',
};

const statusText = (product: Product, status: ListingStatus): string => {
  if (status === 'sold') {return 'Vendido · solo tú lo ves';}
  if (status === 'expired') {return 'Venció · solo tú lo ves';}
  if (status === 'removed') {return 'Lo retiró la moderación';}
  const days = daysLeft(product);
  return `Publicado · vence en ${days} ${days === 1 ? 'día' : 'días'}`;
};

const eventWhen = (iso: string) =>
  new Date(iso).toLocaleString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const Action: React.FC<{ label: string; icon: string; onPress: () => void; danger?: boolean; disabled?: boolean }> = ({
  label, icon, onPress, danger, disabled,
}) => {
  const color = danger ? '#B42318' : colors.primary;
  return (
    <TouchableOpacity
      style={[styles.action, disabled && styles.disabled]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      activeOpacity={0.7}>
      <MaterialCommunityIcons name={icon} size={18} color={color} />
      <Text style={[styles.actionText, { color }]}>{label}</Text>
    </TouchableOpacity>
  );
};

/** The student's own listings and events: edit, mark as sold, renew or delete. */
export const MyListingsScreen: React.FC = () => <OwnListings />;

/** Only the events, for Comunidad. */
export const MyEventsScreen: React.FC = () => <OwnListings eventsOnly />;

const OwnListings: React.FC<{ eventsOnly?: boolean }> = ({ eventsOnly = false }) => {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<RouteProp<PostStackParamList, 'MyListings'>>();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<'products' | 'events'>(eventsOnly ? 'events' : route.params?.tab ?? 'products');
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const { myProducts, myProductsError } = useMarketplaceStore();
  const { myEvents, myEventsError } = useEventStore();

  useHideNavbar(true);

  const load = useCallback(async () => {
    await Promise.all([
      eventsOnly ? null : useMarketplaceStore.getState().fetchMyProducts(),
      useEventStore.getState().fetchMyEvents(),
    ]);
    setLoaded(true);
  }, [eventsOnly]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const change = async (product: Product, changes: ProductChanges) => {
    setBusyId(product.id);
    try {
      await useMarketplaceStore.getState().updateProduct(product, changes);
    } catch {
      showDialog('No se guardó el cambio', 'Revisa tu conexión e intenta de nuevo.');
    }
    setBusyId(null);
  };

  const confirmDelete = (title: string, message: string, id: string, remove: () => Promise<boolean>) =>
    showDialog(title, message, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          setBusyId(id);
          const ok = await remove();
          setBusyId(null);
          if (!ok) {showDialog('No se pudo eliminar', 'Revisa tu conexión e intenta de nuevo.');}
        },
      },
    ]);

  const deleteProduct = (product: Product) =>
    confirmDelete('¿Eliminar este anuncio?', `"${product.title}" y sus fotos se borran para siempre.`, product.id, () =>
      useMarketplaceStore.getState().deleteProduct(product).then(() => true, () => false));

  const deleteEvent = (event: Event) =>
    confirmDelete(
      '¿Eliminar este evento?',
      event.attendeesCount > 0
        ? `"${event.title}" se borra para siempre. Quienes confirmaron (${event.attendeesCount}) ya no lo verán y no reciben aviso.`
        : `"${event.title}" se borra para siempre.`,
      event.id,
      () => useEventStore.getState().deleteEvent(event),
    );

  // Events live in the Comunidad tab.
  const openEvents = (screen: string, params?: object) => {
    if (eventsOnly) {
      navigation.navigate(screen as never, params as never);
      return;
    }
    const tabs = navigation.getParent();
    const state = tabs?.getState();
    const returnTab = state?.routes[state.index ?? 0]?.name;
    tabs?.navigate('events' as never, { screen, params: { ...params, returnTab }, initial: false } as never);
  };

  const renderProduct = (product: Product) => {
    const status = listingStatus(product);
    const busy = busyId === product.id;
    const canRenew = status === 'expired' || (status === 'active' && daysLeft(product) <= RENEW_WINDOW_DAYS);
    return (
      <View key={product.id} style={styles.card}>
        <TouchableOpacity
          style={styles.summary}
          onPress={() => navigation.navigate('PostDetails', { productData: product })}
          accessibilityRole="button"
          activeOpacity={0.7}>
          <Thumb uri={product.imageUrls[0] ?? product.imageUrl} {...categoryLook(product.category)} />
          <View style={styles.text}>
            <Text style={styles.title} numberOfLines={2}>{product.title}</Text>
            <Text style={styles.meta}>{formatListingPrice(product.price, product.category === 'HOUSING')}</Text>
            <Text style={[styles.status, { color: STATUS_COLOR[status] }]}>{statusText(product, status)}</Text>
          </View>
        </TouchableOpacity>
        <View style={styles.actions}>
          {status !== 'removed' ? (
            <Action label="Editar" icon="pencil-outline" disabled={busy} onPress={() => navigation.navigate('CreatePost', { product })} />
          ) : null}
          {status === 'active' ? (
            <Action
              label={product.category === 'HOUSING' ? 'Arrendado' : 'Vendido'}
              icon="check-circle-outline"
              disabled={busy}
              onPress={() => change(product, { soldAt: new Date().toISOString() })}
            />
          ) : null}
          {status === 'sold' ? (
            <Action
              label="Volver a publicar"
              icon="refresh"
              disabled={busy}
              onPress={() => change(product, { soldAt: null, expiresAt: renewedUntil() })}
            />
          ) : null}
          {canRenew ? (
            <Action label="Renovar" icon="refresh" disabled={busy} onPress={() => change(product, { expiresAt: renewedUntil() })} />
          ) : null}
          <Action label="Eliminar" icon="trash-can-outline" danger disabled={busy} onPress={() => deleteProduct(product)} />
        </View>
      </View>
    );
  };

  const renderEvent = (event: Event) => (
    <View key={event.id} style={styles.card}>
      <TouchableOpacity
        style={styles.summary}
        onPress={() => openEvents('EventDetail', { eventId: event.id })}
        accessibilityRole="button"
        activeOpacity={0.7}>
        <Thumb uri={event.imageUrl} icon="calendar-star" />
        <View style={styles.text}>
          <Text style={styles.title} numberOfLines={2}>{event.title}</Text>
          <Text style={styles.meta}>{eventWhen(event.startTime)}</Text>
          <Text style={[styles.status, { color: event.isAccepted ? colors.primary : '#B45309' }]}>
            {event.isAccepted
              ? `Publicado · ${event.attendeesCount} ${event.attendeesCount === 1 ? 'asistente' : 'asistentes'}`
              : 'En revisión · solo tú lo ves'}
          </Text>
        </View>
      </TouchableOpacity>
      <View style={styles.actions}>
        <Action label="Editar" icon="pencil-outline" disabled={busyId === event.id} onPress={() => openEvents('CreateEvent', { event })} />
        <Action label="Eliminar" icon="trash-can-outline" danger disabled={busyId === event.id} onPress={() => deleteEvent(event)} />
      </View>
    </View>
  );

  const renderList = () => {
    const items = tab === 'products' ? myProducts : myEvents;
    const failed = tab === 'products' ? myProductsError : myEventsError;
    if (!loaded && items.length === 0) {return <ActivityIndicator color={colors.primary} style={styles.loader} />;}
    if (failed && items.length === 0) {
      return <LoadError what={tab === 'products' ? 'tus anuncios' : 'tus eventos'} onRetry={refresh} retrying={refreshing} />;
    }
    if (items.length === 0) {
      return tab === 'products' ? (
        <EmptyState
          icon="tag-outline"
          title="No tienes anuncios"
          text="Lo que publiques en el Mercado aparece aquí para editarlo o marcarlo como vendido."
          action={{ label: 'Publicar un producto', icon: 'plus', onPress: () => navigation.navigate('CreatePost') }}
        />
      ) : (
        <EmptyState
          icon="calendar-star"
          title="No tienes eventos próximos"
          text="Los eventos que crees aparecen aquí hasta que terminen."
          action={{ label: 'Crear evento', icon: 'plus', onPress: () => openEvents('CreateEvent') }}
        />
      );
    }
    return tab === 'products' ? myProducts.map(renderProduct) : myEvents.map(renderEvent);
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title={eventsOnly ? 'Mis eventos' : 'Mis publicaciones'} onBack={() => navigation.goBack()} />
      {eventsOnly ? null : (
        <SegmentedControl
          style={styles.segments}
          value={tab}
          onChange={setTab}
          segments={[
            { key: 'products', label: 'Anuncios', icon: 'tag-outline' },
            { key: 'events', label: 'Eventos', icon: 'calendar-star' },
          ]}
        />
      )}
      <ScrollView
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}>
        {renderList()}
      </ScrollView>
    </View>
  );
};

const Thumb: React.FC<{ uri?: string | null; icon: string; color?: string; ink?: string }> = ({
  uri, icon, color = valley.maiz, ink = valley.noche,
}) =>
  uri ? (
    <Image source={{ uri }} style={styles.thumb} />
  ) : (
    <View style={[styles.thumb, styles.thumbEmpty, { backgroundColor: color }]}>
      <MaterialCommunityIcons name={icon} size={44} color={ink} />
    </View>
  );

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: valley.papel },
  flex: { flex: 1 },
  text: { flex: 1, paddingVertical: 12, justifyContent: 'center' },
  segments: { marginHorizontal: 20, marginBottom: 12 },
  list: { paddingHorizontal: 20, paddingTop: 4, gap: 12 },
  loader: { marginTop: 48 },
  card: { backgroundColor: colors.white, borderRadius: 4, borderTopRightRadius: 34, overflow: 'hidden' },
  summary: { flexDirection: 'row', gap: 14, paddingRight: 18 },
  thumb: { width: 100, minHeight: 100, alignSelf: 'stretch', backgroundColor: valley.maiz },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 19, lineHeight: 21, fontWeight: '800', color: valley.tinta },
  meta: { fontSize: 14, color: colors.textSecondary, marginTop: 2 },
  status: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 1, borderTopColor: '#EEF1EF', paddingHorizontal: 4 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 10 },
  actionText: { fontSize: 14, fontWeight: '600' },
  disabled: { opacity: 0.4 },
});
