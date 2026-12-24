import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Share,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { useRoute, RouteProp, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Trip, TripRequest } from '../../domain/entities/trip.entity';
import { useTripStore } from '../store/trip.store';
import { valley } from '../../../../config/colors';
import { RideStackParamList } from '../../../../navigation/types';
import { useHideNavbar } from '../../../../hooks/useHideNavbar';
import { ConfirmationModal } from '../../../../components/modals/ConfirmationModal';
import { SuccessModal } from '../../../../components/modals/SuccessModal';
import { ErrorModal } from '../../../../components/modals/ErrorModal';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { Button } from '../../../../components/ui/Button';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { Text } from '../../../../components/ui/Text';
import { formatDay, formatTime, freeSeats } from '../../utils/trip-format';
import { Avatar } from '../components/Avatar';
import { BlockLink } from '../../../blocks/presentation/components/BlockLink';
import { RouteMap } from '../components/RouteMap';
import { Seats } from '../components/Seats';

type ManageTripRequestsScreenRouteProp = RouteProp<RideStackParamList, 'ManageTripRequests'>;
type ManageTripRequestsScreenNavigationProp = NativeStackNavigationProp<
  RideStackParamList,
  'ManageTripRequests'
>;

export const ManageTripRequestsScreen = () => {
  const route = useRoute<ManageTripRequestsScreenRouteProp>();
  const navigation = useNavigation<ManageTripRequestsScreenNavigationProp>();
  const { tripId } = route.params;
  const { width } = useWindowDimensions();

  const { trips, myTrips, fetchTripById, confirmPassenger, rejectRequest } = useTripStore();
  const trip = [...trips, ...myTrips].find((t: Trip) => t.id === tripId) || null;
  const [loading, setLoading] = useState(!trip);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useHideNavbar(true);

  useEffect(() => {
    fetchTripData();
  }, [tripId]);

  const fetchTripData = async () => {
    try {
      if (!trip) setLoading(true);
      await fetchTripById(tripId);
    } catch (error: any) {
      console.error('Error fetching trip:', error);
      setErrorMessage('No se pudo cargar el viaje');
      setShowErrorModal(true);
      setTimeout(() => {
        navigation.goBack();
      }, 2000);
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (requestId: string) => {
    if (!trip) return;

    try {
      setActionLoading(requestId);
      await confirmPassenger(tripId, requestId);
      setSuccessMessage('Ya tiene su puesto. Le avisamos que va contigo.');
      setShowSuccessModal(true);
      fetchTripData(); // Refrescar datos
    } catch (error: any) {
      setErrorMessage(
        error.response?.data?.message || error.message || 'No se pudo aceptar la solicitud. Intenta nuevamente.'
      );
      setShowErrorModal(true);
    } finally {
      setActionLoading(null);
    }
  };

  /** Blocking someone who is still waiting for an answer also answers no. */
  const rejectBlocked = (requestId: string) =>
    rejectRequest(tripId, requestId)
      .then(fetchTripData)
      .catch(() => {
        setErrorMessage('Quedó bloqueada, pero no pudimos rechazar su solicitud. Recházala desde aquí.');
        setShowErrorModal(true);
      });

  const handleReject = (requestId: string) => {
    setSelectedRequestId(requestId);
    setShowRejectModal(true);
  };

  const confirmReject = async () => {
    if (!selectedRequestId) return;

    try {
      setActionLoading(selectedRequestId);
      setShowRejectModal(false);
      await rejectRequest(tripId, selectedRequestId);
      setSuccessMessage('Rechazamos la solicitud y le avisamos.');
      setShowSuccessModal(true);
      fetchTripData(); // Refrescar datos
    } catch (error: any) {
      setErrorMessage(
        error.response?.data?.message || error.message || 'No se pudo rechazar la solicitud. Intenta nuevamente.'
      );
      setShowErrorModal(true);
    } finally {
      setActionLoading(null);
      setSelectedRequestId(null);
    }
  };

  const pendingRequests = trip?.requests?.filter((req: TripRequest) => req.status === 'PENDING') || [];
  const confirmedPassengers = trip?.requests?.filter((req: TripRequest) => req.status === 'ACCEPTED') || [];
  const availableSeats = trip?.availableSeats ?? 0;

  const shareTrip = () => {
    if (!trip) {return;}
    const when = new Date(trip.departureTime).toLocaleString('es-ES', {
      weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit',
    });
    Share.share({
      message: `Comparto viaje: ${trip.origin} → ${trip.destination}\n${when}\nBúscalo en Viajes, en CamPlus.`,
    }).catch(() => {});
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Solicitudes" onBack={() => navigation.goBack()} />

      {!trip ? (
        loading ? (
          <ActivityIndicator style={styles.loading} size="large" color={valley.selva} />
        ) : (
          <EmptyState
            icon="road-variant"
            title="No encontramos este viaje"
            text="Revisa tu conexión e intenta de nuevo."
            action={{ label: 'Reintentar', onPress: fetchTripData }}
          />
        )
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.trip}>
            <RouteMap id={trip.id} width={width - 40} height={80} date={new Date(trip.departureTime)} />
            <View style={styles.tripBody}>
              <Text style={styles.route}>{trip.origin} a {trip.destination}</Text>
              <Text style={styles.muted}>{formatDay(trip.departureTime)}, {formatTime(trip.departureTime)}</Text>
              <View style={styles.seats}>
                <Seats taken={confirmedPassengers.length} free={availableSeats} size="large" />
                <Text style={styles.seatsText}>
                  {confirmedPassengers.length === 1 ? 'Va 1 pasajero. ' : confirmedPassengers.length > 1 ? `Van ${confirmedPassengers.length} pasajeros. ` : ''}
                  {freeSeats(availableSeats)}
                </Text>
              </View>
              {confirmedPassengers.map(request => (
                <View key={request.id} style={styles.person}>
                  <Avatar name={request.passenger.name} url={request.passenger.avatarUrl} size={36} />
                  <Text style={[styles.name, styles.flex]}>{request.passenger.name || 'Pasajero'}</Text>
                  <BlockLink compact person={request.passenger} />
                </View>
              ))}
            </View>
          </View>

          {pendingRequests.length > 0 ? (
            <>
              <Text style={styles.sectionTitle}>Quieren ir contigo</Text>
              {pendingRequests.map((request: TripRequest) => (
                <View key={request.id} style={styles.request}>
                  <View style={styles.person}>
                    <Avatar name={request.passenger.name} url={request.passenger.avatarUrl} size={52} />
                    <View style={styles.flex}>
                      <Text style={styles.requestName}>{request.passenger.name}</Text>
                      <Text style={styles.muted}>{request.passenger.career || 'Carrera no especificada'}</Text>
                    </View>
                    <BlockLink compact person={request.passenger} onBlocked={() => rejectBlocked(request.id)} />
                  </View>
                  <View style={styles.actions}>
                    <Button
                      label="Rechazar"
                      variant="secondary"
                      style={styles.action}
                      disabled={actionLoading === request.id}
                      onPress={() => handleReject(request.id)}
                    />
                    <Button
                      label="Aceptar"
                      style={styles.action}
                      loading={actionLoading === request.id}
                      disabled={availableSeats === 0}
                      onPress={() => handleAccept(request.id)}
                    />
                  </View>
                </View>
              ))}
            </>
          ) : (
            <EmptyState
              icon="seat-passenger"
              title="No hay solicitudes pendientes"
              text="Comparte el viaje para llenar los puestos."
              action={{ label: 'Compartir viaje', icon: 'share-variant', onPress: shareTrip }}
            />
          )}
        </ScrollView>
      )}

      {/* Modals */}
      <ConfirmationModal
        visible={showRejectModal}
        title="Rechazar solicitud"
        message="No irá en este viaje y le avisaremos. No se puede deshacer."
        confirmText="Rechazar"
        cancelText="Cancelar"
        type="danger"
        icon="alert-circle"
        onConfirm={confirmReject}
        onCancel={() => {
          setShowRejectModal(false);
          setSelectedRequestId(null);
        }}
      />

      <SuccessModal
        visible={showSuccessModal}
        title="Listo"
        message={successMessage}
        onClose={() => {
          setShowSuccessModal(false);
          setSuccessMessage('');
        }}
      />

      <ErrorModal
        visible={showErrorModal}
        message={errorMessage}
        onClose={() => {
          setShowErrorModal(false);
          setErrorMessage('');
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: valley.papel },
  loading: { paddingVertical: 60 },
  scrollContent: { padding: 20, paddingTop: 8, paddingBottom: 48 },
  trip: { backgroundColor: '#FFFFFF', borderRadius: 6, borderTopRightRadius: 40, overflow: 'hidden' },
  tripBody: { padding: 18, gap: 4 },
  route: { fontSize: 21, lineHeight: 24, fontWeight: '800', color: valley.tinta },
  muted: { fontSize: 14, lineHeight: 19, color: '#4C5A53' },
  seats: { gap: 8, marginTop: 10 },
  seatsText: { fontSize: 15, fontWeight: '600', color: valley.selva },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
  name: { fontSize: 16, fontWeight: '700', color: valley.tinta },
  sectionTitle: { fontSize: 26, fontWeight: '800', color: valley.tinta, letterSpacing: -0.3, marginTop: 28, marginBottom: 12 },
  request: { padding: 18, paddingTop: 10, marginBottom: 12, gap: 16, backgroundColor: '#FFFFFF', borderRadius: 6, borderBottomRightRadius: 34 },
  requestName: { fontSize: 19, lineHeight: 22, fontWeight: '800', color: valley.tinta },
  actions: { flexDirection: 'row', gap: 10 },
  action: { flex: 1, paddingHorizontal: 8 },
});
