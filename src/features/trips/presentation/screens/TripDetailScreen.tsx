import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useFocusEffect, useRoute, RouteProp, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { valley } from '../../../../config/colors';
import { openWhatsApp } from '../../../../core/utils/monetization';
import { RideStackParamList } from '../../../../navigation/types';
import { useHideNavbar } from '../../../../hooks/useHideNavbar';
import { useAuthStore } from '../../../../features/auth/presentation/store/auth.store';
import { ReportLink } from '../../../reports/presentation/components/ReportLink';
import { BlockLink } from '../../../blocks/presentation/components/BlockLink';
import { ConfirmationModal } from '../../../../components/modals/ConfirmationModal';
import { SuccessModal } from '../../../../components/modals/SuccessModal';
import { ErrorModal } from '../../../../components/modals/ErrorModal';
import { Button } from '../../../../components/ui/Button';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { Text } from '../../../../components/ui/Text';
import { PriceTag } from '../../../marketplace/presentation/components/PriceTag';
import { driverRating, formatDay, formatTime, formatTripPrice, freeSeats, hasLeft, ratingState, requestsWith } from '../../utils/trip-format';
import { detailRoad, lightAt } from '../../utils/route-art';
import { useTripStore } from '../store/trip.store';
import { Avatar } from '../components/Avatar';
import { RouteMap } from '../components/RouteMap';
import { SafetySheet } from '../components/SafetySheet';
import { Seats } from '../components/Seats';
import { showDialog } from '../../../../components/Dialog';

type TripDetailScreenRouteProp = RouteProp<RideStackParamList, 'TripDetail'>;
type TripDetailScreenNavigationProp = NativeStackNavigationProp<RideStackParamList, 'TripDetail'>;

const MAP_HEIGHT = 300;

export const TripDetailScreen = () => {
  const route = useRoute<TripDetailScreenRouteProp>();
  const navigation = useNavigation<TripDetailScreenNavigationProp>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { tripId } = route.params;

  const { user: profile } = useAuthStore();
  const { trips, myTrips, joinTrip, cancelTrip, fetchTripById } = useTripStore();
  const trip = [...trips, ...myTrips].find(t => t.id === tripId) || null;
  const [loading, setLoading] = useState(!trip);
  const [actionLoading, setActionLoading] = useState(false);
  const [showReserveModal, setShowReserveModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [safetyOpen, setSafetyOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const road = useMemo(() => detailRoad(tripId, width), [tripId, width]);

  useHideNavbar(true);

  // Also when coming back from editing or from the requests.
  useFocusEffect(useCallback(() => {
    let alive = true;
    fetchTripById(tripId).finally(() => { if (alive) {setLoading(false);} });
    return () => { alive = false; };
  }, [tripId, fetchTripById]));

  const back = (
    <TouchableOpacity
      style={[styles.topButton, { top: insets.top + 12 }]}
      onPress={() => navigation.goBack()}
      accessibilityRole="button"
      accessibilityLabel="Volver">
      <MaterialCommunityIcons name="arrow-left" size={22} color="#FFFFFF" />
    </TouchableOpacity>
  );

  if (!trip) {
    return (
      <View style={[styles.container, styles.center]}>
        {loading ? (
          <ActivityIndicator size="large" color={valley.selva} />
        ) : (
          <EmptyState
            icon="road-variant"
            title="No encontramos este viaje"
            text="Puede que ya no esté publicado o que no haya conexión."
            action={{ label: 'Volver', onPress: () => navigation.goBack() }}
          />
        )}
        {back}
      </View>
    );
  }

  const handleContact = () => {
    if (!trip.contactPhone) {
      setErrorMessage('El conductor no tiene número de contacto');
      return;
    }
    const phone = trip.contactPhone;
    openWhatsApp(phone, `Hola, vi en CamPlus tu viaje de ${trip.origin} a ${trip.destination}.`)
      .then(opened => { if (!opened) {showDialog('Teléfono del conductor', phone);} })
      .catch(() => showDialog('No se pudo abrir WhatsApp', `Su número es ${phone}.`));
  };

  const confirmReserve = async () => {
    try {
      setActionLoading(true);
      setShowReserveModal(false);
      await joinTrip(tripId);
      setShowSuccessModal(true);
    } catch (error: any) {
      setErrorMessage(error.message || 'No se pudo reservar el viaje. Intenta nuevamente.');
    } finally {
      setActionLoading(false);
    }
  };

  const confirmCancel = async () => {
    setShowCancelModal(false);
    setActionLoading(true);
    try {
      await cancelTrip(tripId);
    } catch {
      setErrorMessage('No se pudo cancelar el viaje. Revisa tu conexión e intenta otra vez.');
    } finally {
      setActionLoading(false);
    }
  };

  const isDriver = trip.driverId === profile?.id;
  const requestStatus = trip.requests?.find(r => r.passengerId === profile?.id)?.status;
  const passengers = requestsWith(trip, 'ACCEPTED');
  const pending = requestsWith(trip, 'PENDING').length;
  const rating = driverRating(trip);
  const light = lightAt(new Date(trip.departureTime));
  const left = hasLeft(trip);
  const cancelled = trip.status === 'CANCELLED';
  const waiting = passengers.length + pending;
  const rate = ratingState(trip, profile?.id);
  const full = trip.status === 'FULL' || trip.availableSeats === 0;

  // Why it can't be booked, or null when it can.
  const closed = cancelled ? 'Viaje cancelado'
    : rate === 'done' ? 'Ya lo calificaste'
    : requestStatus === 'ACCEPTED' ? 'Vas en este viaje'
    : requestStatus ? (left ? 'Ya salió' : 'Solicitud enviada')
    : left ? 'Ya salió'
    : full ? 'Sin puestos'
    : null;

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + (isDriver ? 32 : 120) }}
        showsVerticalScrollIndicator={false}
        bounces={false}>
        <RouteMap id={trip.id} width={width} height={MAP_HEIGHT} date={new Date(trip.departureTime)} road={road} drive={0} />

        {/* The price hangs between the map and the band, as in Mercado. */}
        <View style={styles.band}>
          <PriceTag price={formatTripPrice(trip.price)} size="large" style={styles.price} />
          <View style={styles.when}>
            <Text style={styles.time}>{formatTime(trip.departureTime)}</Text>
            <Text style={styles.day}>{formatDay(trip.departureTime)}</Text>
            {cancelled ? <Text style={styles.cancelled}>Cancelado</Text> : null}
          </View>
          <View style={styles.stop} accessible accessibilityLabel={`Sale de ${trip.origin}`}>
            <View style={[styles.pin, { backgroundColor: light.start }]} />
            <Text style={styles.stopText}>{trip.origin}</Text>
          </View>
          <View style={styles.link} />
          <View style={styles.stop} accessible accessibilityLabel={`Llega a ${trip.destination}`}>
            <View style={[styles.pin, { backgroundColor: light.end }]} />
            <Text style={styles.stopText}>{trip.destination}</Text>
          </View>
        </View>

        <View style={styles.content}>
          {isDriver ? cancelled ? null : (
            <TouchableOpacity
              style={[styles.manage, pending > 0 && styles.managePending]}
              onPress={() => navigation.navigate('ManageTripRequests', { tripId })}
              activeOpacity={0.85}
              accessibilityRole="button">
              <View style={styles.flex}>
                <Text style={styles.manageTitle}>Gestionar solicitudes</Text>
                <Text style={styles.manageText}>
                  {pending > 0 ? `${pending} ${pending === 1 ? 'persona quiere' : 'personas quieren'} ir contigo` : 'No hay solicitudes pendientes'}
                </Text>
              </View>
              <MaterialCommunityIcons name="arrow-right" size={24} color={valley.tinta} />
            </TouchableOpacity>
          ) : (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Quién maneja</Text>
              <View style={styles.driver}>
                <Avatar name={trip.driver.name} url={trip.driver.avatarUrl} size={60} />
                <View style={styles.flex}>
                  <Text style={styles.name}>{trip.driver.name}</Text>
                  <Text style={styles.muted}>{trip.driver.career || 'Estudiante'}</Text>
                </View>
                {rating ? (
                  <View style={styles.rating} accessible accessibilityLabel={`Calificación ${rating}`}>
                    <MaterialCommunityIcons name="star" size={20} color={valley.selva} />
                    <Text style={styles.name}>{rating}</Text>
                  </View>
                ) : null}
              </View>
              <View style={styles.pair}>
                <Button label="Mensaje" icon="whatsapp" variant="secondary" onPress={handleContact} style={styles.half} />
                <Button label="Seguridad" icon="shield-alert-outline" variant="secondary" onPress={() => setSafetyOpen(true)} style={styles.half} />
              </View>
            </View>
          )}

          {isDriver && !left && !cancelled ? (
            <Button label="Editar viaje" icon="pencil-outline" variant="secondary" onPress={() => navigation.navigate('EditTrip', { tripId })} />
          ) : null}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Quién va</Text>
            <Seats taken={passengers.length} free={trip.availableSeats} size="large" />
            <Text style={styles.seats}>
              {passengers.length > 0 ? `${passengers.length} de ${passengers.length + trip.availableSeats} ocupados. ` : ''}
              {freeSeats(trip.availableSeats)}
            </Text>
            {passengers.map(r => (
              <View key={r.id} style={styles.passenger}>
                <Avatar name={r.passenger.name} url={r.passenger.avatarUrl} size={36} />
                <Text style={styles.name}>{r.passengerId === profile?.id ? 'Tú' : r.passenger.name || 'Pasajero'}</Text>
              </View>
            ))}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>El auto</Text>
            {trip.vehicle ? (
              <View style={styles.car}>
                <View style={styles.flex}>
                  <Text style={styles.name}>{trip.vehicle.model}</Text>
                  {trip.vehicle.color ? <Text style={styles.muted}>{trip.vehicle.color}</Text> : null}
                </View>
                {trip.vehicle.plate ? <Text style={styles.plate} selectable>{trip.vehicle.plate}</Text> : null}
              </View>
            ) : (
              <Text style={styles.text}>
                {isDriver || requestStatus === 'ACCEPTED'
                  ? 'Este viaje no tiene datos del auto.'
                  : 'Verás el auto y la placa cuando te acepten.'}
              </Text>
            )}
          </View>

          {trip.notes ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Notas</Text>
              <Text style={styles.text}>{trip.notes}</Text>
            </View>
          ) : null}

          {isDriver && !left && !cancelled ? (
            <Button label="Cancelar viaje" icon="close" variant="secondary" loading={actionLoading} onPress={() => setShowCancelModal(true)} />
          ) : null}

          {!isDriver && (
            <View>
              <ReportLink target="TRIP" id={trip.id} />
              <BlockLink person={{ id: trip.driverId, name: trip.driver?.name }} onBlocked={navigation.goBack} />
            </View>
          )}
        </View>
      </ScrollView>

      {back}

      {!isDriver ? (
        <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
          {rate === 'open' ? (
            <Button label="Calificar conductor" icon="star" onPress={() => navigation.navigate('RateDriver', { tripId })} />
          ) : closed ? (
            <View style={[styles.closed, requestStatus && !cancelled && styles.closedMine]} accessible>
              {requestStatus && !cancelled ? (
                <MaterialCommunityIcons name={requestStatus === 'ACCEPTED' ? 'check' : 'clock-outline'} size={20} color={valley.selva} />
              ) : null}
              <Text style={styles.closedText}>{closed}</Text>
            </View>
          ) : (
            <Button label="Reservar un puesto" icon="seat-passenger" loading={actionLoading} onPress={() => setShowReserveModal(true)} />
          )}
        </View>
      ) : null}

      <ConfirmationModal
        visible={showReserveModal}
        title="Reservar un puesto"
        message={`${trip.origin} a ${trip.destination}, ${formatDay(trip.departureTime).toLowerCase()} a las ${formatTime(trip.departureTime)}. Te avisaremos cuando el conductor acepte tu solicitud.`}
        confirmText="Reservar"
        cancelText="Cancelar"
        icon="car"
        onConfirm={confirmReserve}
        onCancel={() => setShowReserveModal(false)}
      />

      <ConfirmationModal
        visible={showCancelModal}
        type="danger"
        title="¿Cancelar este viaje?"
        message={waiting > 0
          ? `Se lo avisaremos a ${waiting === 1 ? 'la persona que pidió puesto' : `las ${waiting} personas que pidieron puesto`}. No se puede deshacer.`
          : 'Dejará de aparecer en Viajes. No se puede deshacer.'}
        confirmText="Sí, cancelar"
        cancelText="Volver"
        onConfirm={confirmCancel}
        onCancel={() => setShowCancelModal(false)}
      />

      <SuccessModal
        visible={showSuccessModal}
        title="Solicitud enviada"
        message="Te avisaremos cuando el conductor la acepte. Mientras tanto, puedes escribirle por WhatsApp."
        onClose={() => setShowSuccessModal(false)}
        icon="check-circle"
      />

      <SafetySheet visible={safetyOpen} onClose={() => setSafetyOpen(false)} />

      <ErrorModal visible={!!errorMessage} message={errorMessage} onClose={() => setErrorMessage('')} />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: valley.papel },
  center: { justifyContent: 'center' },
  topButton: {
    position: 'absolute',
    left: 16,
    width: 44,
    height: 44,
    borderRadius: 6,
    borderTopRightRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: valley.tinta,
  },
  band: { paddingHorizontal: 22, paddingBottom: 26, borderBottomRightRadius: 64, backgroundColor: valley.selva },
  price: { marginTop: -30, marginBottom: 10 },
  when: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 14 },
  time: { fontSize: 76, lineHeight: 78, fontWeight: '800', color: '#FFFFFF', letterSpacing: -3 },
  day: { fontSize: 24, fontWeight: '700', color: '#FFFFFF' },
  cancelled: { fontSize: 18, fontWeight: '800', color: valley.maiz },
  stop: { flexDirection: 'row', gap: 14, paddingRight: 30 },
  pin: { width: 16, height: 16, borderRadius: 8, marginTop: 5, borderWidth: 2, borderColor: '#FFFFFF' },
  link: { width: 2, height: 14, marginLeft: 7, marginVertical: 2, backgroundColor: valley.maiz },
  stopText: { flex: 1, fontSize: 21, lineHeight: 25, fontWeight: '700', color: '#FFFFFF' },
  content: { padding: 22, gap: 30 },
  section: { gap: 12 },
  sectionTitle: { fontSize: 22, fontWeight: '800', color: valley.tinta },
  driver: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pair: { flexDirection: 'row', gap: 10 },
  half: { flex: 1, paddingHorizontal: 8 },
  name: { fontSize: 16, fontWeight: '700', color: valley.tinta },
  muted: { fontSize: 14, color: '#4C5A53', marginTop: 2 },
  text: { fontSize: 16, lineHeight: 24, color: '#33413A' },
  seats: { fontSize: 15, fontWeight: '600', color: valley.selva },
  passenger: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  car: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 4,
    borderTopRightRadius: 34,
    backgroundColor: '#FFFFFF',
  },
  plate: {
    fontSize: 20,
    fontWeight: '800',
    color: valley.tinta,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 10,
    borderWidth: 2,
    borderColor: valley.tinta,
    borderRadius: 4,
  },
  manage: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 18, borderRadius: 6, borderBottomRightRadius: 34, backgroundColor: '#FFFFFF' },
  managePending: { backgroundColor: valley.maiz },
  manageTitle: { fontSize: 21, fontWeight: '800', color: valley.tinta },
  manageText: { fontSize: 15, color: '#33413A', marginTop: 2 },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 20, paddingTop: 14, backgroundColor: '#FFFFFF' },
  closed: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 6, borderTopRightRadius: 24, backgroundColor: '#E9EFEC' },
  closedMine: { backgroundColor: '#DCEBE3' },
  closedText: { fontSize: 16, fontWeight: '700', color: valley.selva },
});
