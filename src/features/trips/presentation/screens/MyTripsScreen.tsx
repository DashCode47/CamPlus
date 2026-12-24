import React, { useState, useCallback, useRef } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { valley } from '../../../../config/colors';
import { RideStackParamList } from '../../../../navigation/types';
import { useHideNavbar } from '../../../../hooks/useHideNavbar';
import { useAuthStore } from '../../../../features/auth/presentation/store/auth.store';
import { LoadError } from '../../../../components/LoadError';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { SegmentedControl } from '../../../../components/SegmentedControl';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { Text } from '../../../../components/ui/Text';
import { Trip, TripType } from '../../domain/entities/trip.entity';
import { TripRepositoryImpl } from '../../data/repositories/trip.repository.impl';
import { hasLeft, ratingState, requestsWith } from '../../utils/trip-format';
import { TripCard } from '../components/TripCard';

type MyTripsScreenNavigationProp = NativeStackNavigationProp<RideStackParamList, 'MyTrips'>;

const repository = new TripRepositoryImpl();
const PAGE = 20;

const EMPTY: Record<TripType, { title: string; text: string }> = {
  created: { title: 'Aún no has creado ningún viaje', text: 'Publica uno desde Viajes, en Ofrezco viaje.' },
  joined: { title: 'Aún no te has unido a ningún viaje', text: 'Cuando reserves un puesto, lo verás aquí.' },
  all: { title: 'No tienes viajes todavía', text: 'Aquí quedan los que publicas y los que reservas.' },
};

export const MyTripsScreen = () => {
  const navigation = useNavigation<MyTripsScreenNavigationProp>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const profileId = useAuthStore(s => s.user?.id);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tripType, setTripType] = useState<TripType>('created');
  const [loadFailed, setLoadFailed] = useState(false);
  const latest = useRef(0);

  useHideNavbar(true);

  const load = useCallback(async () => {
    if (!profileId) {
      setLoading(false);
      return;
    }
    const request = ++latest.current;
    setLoading(true);
    setLoadFailed(false);
    const result = await repository.getUserTrips(profileId, { type: tripType });
    // A slower answer from the previous tab must not land on this one.
    if (request !== latest.current) {return;}
    setTrips(result.isRight() ? result.value : []);
    setLoadFailed(result.isLeft());
    setLoading(false);
  }, [profileId, tripType]);

  // Also on return: accepting or editing changes what the cards say.
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const changeType = (type: TripType) => {
    if (type === tripType) {return;}
    setTrips([]);
    setTripType(type);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const isPast = (trip: Trip) => hasLeft(trip) || trip.status === 'CANCELLED';
  const myRequest = (trip: Trip) => trip.requests?.find(r => r.passengerId === profileId);

  const statusOf = (trip: Trip): { label: string; alert?: boolean } | undefined => {
    if (trip.status === 'CANCELLED') {return { label: 'Cancelado', alert: true };}
    if (trip.userRole === 'driver') {
      const pending = requestsWith(trip, 'PENDING').length;
      if (hasLeft(trip)) {return { label: 'Ya salió' };}
      if (pending > 0) {return { label: `${pending} ${pending === 1 ? 'solicitud' : 'solicitudes'}`, alert: true };}
      return { label: trip.status === 'FULL' ? 'Completo' : 'Activo' };
    }
    const rate = ratingState(trip, profileId);
    if (rate) {return { label: rate === 'done' ? 'Calificado' : 'Ya salió' };}
    const status = myRequest(trip)?.status;
    if (status === 'ACCEPTED') {return { label: 'Aceptado' };}
    if (status === 'REJECTED') {return { label: 'Rechazado', alert: true };}
    return { label: hasLeft(trip) ? 'Ya salió' : 'Solicitado' };
  };

  const renderTrip = (trip: Trip) => {
    const own = trip.userRole === 'driver';
    const past = isPast(trip);
    return (
      <TripCard
        key={trip.id}
        trip={trip}
        width={width - PAGE * 2}
        own={own}
        past={past && ratingState(trip, profileId) !== 'open'}
        status={statusOf(trip)}
        onPress={() => navigation.navigate('TripDetail', { tripId: trip.id })}
        action={own && !past
          ? {
              label: 'Solicitudes',
              primary: requestsWith(trip, 'PENDING').length > 0,
              onPress: () => navigation.navigate('ManageTripRequests', { tripId: trip.id }),
            }
          : ratingState(trip, profileId) === 'open'
            ? { label: 'Calificar', primary: true, onPress: () => navigation.navigate('RateDriver', { tripId: trip.id }) }
            : undefined}
      />
    );
  };

  const coming = (status: string) => trips.filter(t => !isPast(t) && myRequest(t)?.status === status);
  const sections = tripType === 'joined'
    ? [
        { title: 'Reservas aceptadas', trips: coming('ACCEPTED') },
        { title: 'Esperan respuesta', trips: coming('PENDING') },
        { title: 'Historial', trips: [...coming('REJECTED'), ...trips.filter(t => isPast(t))] },
      ]
    : [
        { title: 'Por salir', trips: trips.filter(t => !isPast(t)).reverse() },
        { title: 'Historial', trips: trips.filter(t => isPast(t)) },
      ];

  return (
    <View style={styles.container}>
      <ScreenHeader title="Mis viajes" onBack={() => navigation.goBack()} />
      <SegmentedControl
        style={styles.segments}
        value={tripType}
        onChange={changeType}
        segments={[
          { key: 'created', label: 'Creados' },
          { key: 'joined', label: 'Unidos' },
          { key: 'all', label: 'Todos' },
        ]}
      />

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={valley.selva} colors={[valley.selva]} />}>
        {loading && trips.length === 0 ? (
          <ActivityIndicator style={styles.loading} size="large" color={valley.selva} />
        ) : loadFailed ? (
          <LoadError what="tus viajes" onRetry={load} />
        ) : trips.length === 0 ? (
          <EmptyState icon="road-variant" {...EMPTY[tripType]} />
        ) : (
          sections.filter(s => s.trips.length > 0).map(section => (
            <View key={section.title} style={styles.section}>
              <Text style={styles.sectionTitle} accessibilityRole="header">{section.title}</Text>
              {section.trips.map(renderTrip)}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: valley.papel },
  segments: { marginHorizontal: PAGE, marginTop: 4, marginBottom: 8 },
  loading: { paddingVertical: 60 },
  section: { paddingHorizontal: PAGE, paddingTop: 12, paddingBottom: 12, gap: 16 },
  sectionTitle: { fontSize: 26, fontWeight: '800', color: valley.tinta, letterSpacing: -0.3, marginBottom: -4 },
});
