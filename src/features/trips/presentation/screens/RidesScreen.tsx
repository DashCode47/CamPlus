import React, { useState, useEffect, useCallback } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { valley } from '../../../../config/colors';
import { globalStyles } from '../../../../config/globalStyles';
import { tick } from '../../../../core/utils/haptics';
import { RideStackParamList } from '../../../../navigation/types';
import { useAuthStore } from '../../../../features/auth/presentation/store/auth.store';
import { LoadError } from '../../../../components/LoadError';
import { ScreenHeader, HeaderButton } from '../../../../components/ScreenHeader';
import { SegmentedControl } from '../../../../components/SegmentedControl';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { Text } from '../../../../components/ui/Text';
import { Trip } from '../../domain/entities/trip.entity';
import { hasLeft, requestsWith } from '../../utils/trip-format';
import { upperRoad } from '../../utils/route-art';
import { useTripStore } from '../store/trip.store';
import { ROUTE_INPUTS_HEIGHT, RouteInputs } from '../components/RouteInputs';
import { RouteMap } from '../components/RouteMap';
import { SafetySheet } from '../components/SafetySheet';
import { TripCard } from '../components/TripCard';

type RidesScreenNavigationProp = NativeStackNavigationProp<RideStackParamList, 'RidesList'>;

type TravelMode = 'search' | 'offer';

const PAGE = 20;

const normalize = (str: string) => str.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export const RidesScreen = () => {
  const navigation = useNavigation<RidesScreenNavigationProp>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { user: profile, fetchCurrentUser: fetchProfile } = useAuthStore();
  const { trips: allTrips, tripsLoading, tripsError, myTrips: allMyTrips, myTripsLoading, myTripsError, fetchTrips, fetchMyTrips } = useTripStore();
  const [refreshing, setRefreshing] = useState(false);
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [travelMode, setTravelMode] = useState<TravelMode>(route.params?.initialTab ?? 'search');
  const [safetyOpen, setSafetyOpen] = useState(false);
  const [drive, setDrive] = useState(0);

  // After publishing, the tab is already open and is asked for "Ofrezco viaje".
  useEffect(() => {
    if (route.params?.initialTab) {setTravelMode(route.params.initialTab);}
  }, [route.params]);

  useEffect(() => {
    if (!profile) {
      fetchProfile();
    }
    AsyncStorage.getItem('rides_disclaimer_seen').then(seen => {
      if (!seen) {
        setSafetyOpen(true);
        AsyncStorage.setItem('rides_disclaimer_seen', '1');
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const load = useCallback(async () => {
    if (!profile?.id) {return;}
    await (travelMode === 'offer' ? fetchMyTrips(profile.id) : fetchTrips());
  }, [travelMode, profile?.id, fetchTrips, fetchMyTrips]);

  // Auto-refresh when screen is focused
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const search = () => {
    tick();
    setDrive(n => n + 1);
    fetchTrips();
  };

  const now = new Date();
  // Other people's trips that have not left yet.
  const trips = allTrips.filter(t => !hasLeft(t, now) && t.status !== 'CANCELLED' && (!profile?.id || t.driverId !== profile.id));
  const found = trips.filter(t =>
    normalize(t.origin).includes(normalize(origin)) && normalize(t.destination).includes(normalize(destination)));
  const myTrips = allMyTrips
    .filter(t => t.driverId === profile?.id && !hasLeft(t, now) && t.status !== 'CANCELLED')
    .sort((a, b) => new Date(a.departureTime).getTime() - new Date(b.departureTime).getTime());

  const createTrip = () => navigation.navigate('CreateTrip');
  const openTrip = (trip: Trip) => navigation.navigate('TripDetail', { tripId: trip.id });

  const renderFound = (trip: Trip) => {
    const request = trip.requests?.find(r => r.passengerId === profile?.id);
    const full = trip.status === 'FULL' || trip.availableSeats === 0;
    const label = request
      ? request.status === 'ACCEPTED' ? 'Aceptado' : 'Solicitado'
      : full ? 'Lleno' : 'Reservar';
    return (
      <TripCard
        key={trip.id}
        trip={trip}
        width={width - PAGE * 2}
        onPress={() => openTrip(trip)}
        action={{ label, primary: !request && !full, disabled: !!request || full, onPress: () => openTrip(trip) }}
      />
    );
  };

  const renderOwn = (trip: Trip) => {
    const pending = requestsWith(trip, 'PENDING').length;
    const accepted = requestsWith(trip, 'ACCEPTED').length;
    const manage = pending + accepted > 0;
    return (
      <TripCard
        key={trip.id}
        trip={trip}
        width={width - PAGE * 2}
        own
        onPress={() => openTrip(trip)}
        status={pending > 0
          ? { label: `${pending} ${pending === 1 ? 'solicitud' : 'solicitudes'}`, alert: true }
          : accepted > 0 ? undefined : { label: 'Esperando solicitudes' }}
        action={{
          label: manage ? 'Gestionar' : 'Editar',
          primary: pending > 0,
          onPress: () => navigation.navigate(manage ? 'ManageTripRequests' : 'EditTrip', { tripId: trip.id }),
        }}
      />
    );
  };

  const renderSearch = () => {
    if (tripsLoading && trips.length === 0) {
      return <ActivityIndicator style={styles.loading} size="large" color={valley.selva} />;
    }
    if (tripsError && trips.length === 0) {
      return <LoadError what="los viajes" onRetry={() => fetchTrips()} />;
    }
    if (trips.length === 0) {
      return (
        <EmptyState
          icon="road-variant"
          title="Todavía no sale nadie"
          text="No hay viajes publicados. Si vas en auto, publica el tuyo y comparte los gastos."
          action={{ label: 'Publicar un viaje', icon: 'plus', onPress: createTrip }}
        />
      );
    }
    if (found.length === 0) {
      return (
        <EmptyState
          icon="map-search-outline"
          title="Nadie va por esa ruta todavía"
          text="Prueba con un lugar más general o mira todos los viajes."
          action={{ label: 'Ver todos', onPress: () => { setOrigin(''); setDestination(''); } }}
        />
      );
    }
    return (
      <>
        <Text style={styles.sectionTitle}>Salen pronto</Text>
        <View style={styles.list}>{found.map(renderFound)}</View>
      </>
    );
  };

  const renderOffer = () => {
    if (myTripsLoading && myTrips.length === 0) {
      return <ActivityIndicator style={styles.loading} size="large" color={valley.selva} />;
    }
    if (myTripsError && myTrips.length === 0) {
      return <LoadError what="tus rutas" onRetry={load} />;
    }
    if (myTrips.length === 0) {
      return (
        <EmptyState
          icon="steering"
          title="No tienes rutas activas"
          text="Cuando publiques una, aquí verás quién quiere ir contigo."
        />
      );
    }
    return (
      <>
        <Text style={styles.sectionTitle}>Mis rutas activas</Text>
        <View style={styles.list}>{myTrips.map(renderOwn)}</View>
      </>
    );
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Viajes"
        left={<HeaderButton icon="history" accessibilityLabel="Mis viajes" onPress={() => navigation.navigate('MyTrips')} />}
        right={<HeaderButton icon="shield-alert-outline" accessibilityLabel="Viaja con cuidado" onPress={() => setSafetyOpen(true)} />}
      />

      {/* Same section switcher as the other tabs */}
      <SegmentedControl
        style={styles.segments}
        value={travelMode}
        onChange={setTravelMode}
        segments={[
          { key: 'search', label: 'Busco viaje', icon: 'magnify' },
          { key: 'offer', label: 'Ofrezco viaje', icon: 'steering' },
        ]}
      />

      <ScrollView
        contentContainerStyle={{ paddingBottom: globalStyles.getBottomSafeArea(insets) + 20 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={valley.selva} colors={[valley.selva]} />}>
        {travelMode === 'search' ? (
          <>
            <RouteInputs
              width={width}
              date={now}
              origin={origin}
              destination={destination}
              onOrigin={setOrigin}
              onDestination={setDestination}
              originPlaceholder="Desde (ej. ESPE)"
              destinationPlaceholder="Hasta (ej. La Marín)"
              drive={drive}
              onSubmit={search}
              action={
                <TouchableOpacity style={styles.search} onPress={search} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel="Buscar ruta">
                  <MaterialCommunityIcons name="magnify" size={28} color={valley.tinta} />
                </TouchableOpacity>
              }
            />
            {renderSearch()}
          </>
        ) : (
          <>
            <View>
              <OfferMap width={width} date={now} />
              <TouchableOpacity style={styles.offer} onPress={createTrip} activeOpacity={0.9} accessibilityRole="button" accessibilityLabel="Publicar nueva ruta">
                <View style={styles.flex}>
                  <Text style={styles.offerTitle}>¿A dónde vas hoy?</Text>
                  <Text style={styles.offerText}>Publica tu ruta y comparte los gastos.</Text>
                </View>
                <View style={styles.plus}>
                  <MaterialCommunityIcons name="plus" size={28} color={valley.tinta} />
                </View>
              </TouchableOpacity>
            </View>
            {renderOffer()}
          </>
        )}
      </ScrollView>

      <SafetySheet visible={safetyOpen} onClose={() => setSafetyOpen(false)} />
    </View>
  );
};

/** The same fields without the signs, so changing section keeps the place. */
const OfferMap: React.FC<{ width: number; date: Date }> = ({ width, date }) => {
  const road = React.useMemo(() => upperRoad(width), [width]);
  return <RouteMap id="valle" width={width} height={ROUTE_INPUTS_HEIGHT} date={date} road={road} drive={0} />;
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: valley.papel },
  segments: { marginHorizontal: PAGE, marginTop: 4, marginBottom: 12 },
  search: {
    width: 52,
    height: 52,
    borderRadius: 6,
    borderTopRightRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: valley.maiz,
  },
  sectionTitle: { fontSize: 26, fontWeight: '800', color: valley.tinta, letterSpacing: -0.3, marginTop: 24, marginBottom: 12, marginHorizontal: PAGE },
  list: { paddingHorizontal: PAGE, gap: 16 },
  loading: { paddingVertical: 60 },
  offer: {
    position: 'absolute',
    left: PAGE,
    right: PAGE,
    bottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 18,
    borderRadius: 6,
    borderTopRightRadius: 48,
    backgroundColor: valley.selva,
  },
  offerTitle: { fontSize: 28, lineHeight: 29, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.4 },
  offerText: { fontSize: 15, lineHeight: 20, color: '#DCEBE3', marginTop: 4 },
  plus: {
    width: 52,
    height: 52,
    borderRadius: 6,
    borderTopRightRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: valley.maiz,
  },
});
