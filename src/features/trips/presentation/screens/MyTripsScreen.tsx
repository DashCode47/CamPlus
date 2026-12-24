import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Trip, TripType } from '../../domain/entities/trip.entity';
import { TripRepositoryImpl } from '../../data/repositories/trip.repository.impl';
import { useAuthStore } from '../../../../features/auth/presentation/store/auth.store';
import {
  Ride,
  TripSectionHeader,
  MyTripItem
} from '../components';
import { colors } from '../../../../config/colors';
import { LoadError } from '../../../../components/LoadError';
import { RideStackParamList } from '../../../../navigation/types';
import { useHideNavbar } from '../../../../hooks/useHideNavbar';
import { ErrorModal } from '../../../../components/modals/ErrorModal';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { Text } from '../../../../components/ui/Text';

type MyTripsScreenNavigationProp = NativeStackNavigationProp<RideStackParamList, 'MyTrips'>;

const repository = new TripRepositoryImpl();

export const MyTripsScreen = () => {
  const navigation = useNavigation<MyTripsScreenNavigationProp>();
  const { user: profile } = useAuthStore();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tripType, setTripType] = useState<TripType>('created'); // Por defecto mostrar solo creados
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);

  useHideNavbar(true);

  useEffect(() => {
    if (!profile) {
      setErrorMessage('Debes iniciar sesión para ver tus viajes');
      setShowErrorModal(true);
      setTimeout(() => {
        navigation.goBack();
      }, 2000);
    } else {
      fetchTrips();
    }
  }, [profile?.id, tripType]);

  const fetchTrips = async () => {
    if (!profile?.id) return;

    try {
      setLoading(true);
      setLoadFailed(false);
      const result = await repository.getUserTrips(profile.id, {
        type: tripType,
      });
      if (result.isRight()) {
        setTrips(result.value);
      } else {
        setTrips([]); // the other tab's trips must not stay here
        setLoadFailed(true);
      }
    } catch (error: any) {
      console.error('Error fetching trips:', error);
      setTrips([]);
      setLoadFailed(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleTripPress = (tripId: string) => {
    navigation.navigate('TripDetail', { tripId });
  };

  const handleManageRequests = (tripId: string) => {
    navigation.navigate('ManageTripRequests', { tripId });
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchTrips();
  }, [profile?.id, tripType]);

  // Convert Trip to Ride format for RideCard component
  const convertTripToRide = (trip: Trip): Ride => {
    const departureDate = new Date(trip.departureTime);
    const timeString = departureDate.toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
    });

    return {
      id: trip.id,
      driver: {
        id: trip.driver.id,
        name: trip.driver.name,
        avatarUrl: trip.driver.avatarUrl || undefined,
        role: trip.driver.averageRating
          ? `Conductor · ${trip.driver.averageRating.toFixed(1)} ⭐`
          : 'Estudiante',
      },
      route: {
        from: trip.origin,
        to: trip.destination,
      },
      schedule: {
        departureTime: `${timeString}h`,
      },
      seats: {
        available: trip.availableSeats,
      },
      price: {
        type: trip.price ? 'fixed' : 'voluntary',
        amount: trip.price || undefined,
      },
    };
  };

  if (loading && trips.length === 0) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Mis viajes" onBack={() => navigation.goBack()} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Cargando viajes...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader title="Mis viajes" onBack={() => navigation.goBack()} />

      <View style={styles.filterContainer}>
        <View style={styles.filterButtons}>
          <TouchableOpacity
            style={[styles.filterButton, tripType === 'created' && styles.filterButtonActive]}
            onPress={() => setTripType('created')}
            activeOpacity={0.7}>
            <MaterialCommunityIcons
              name="car"
              size={20}
              color={tripType === 'created' ? colors.white : colors.primaryDark}
            />
            <Text
              style={[
                styles.filterButtonText,
                tripType === 'created' && styles.filterButtonTextActive,
              ]}>
              Creados
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, tripType === 'joined' && styles.filterButtonActive]}
            onPress={() => setTripType('joined')}
            activeOpacity={0.7}>
            <MaterialCommunityIcons
              name="account-plus"
              size={20}
              color={tripType === 'joined' ? colors.white : colors.primaryDark}
            />
            <Text
              style={[
                styles.filterButtonText,
                tripType === 'joined' && styles.filterButtonTextActive,
              ]}>
              Unidos
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, tripType === 'all' && styles.filterButtonActive]}
            onPress={() => setTripType('all')}
            activeOpacity={0.7}>
            <MaterialCommunityIcons
              name="format-list-bulleted"
              size={20}
              color={tripType === 'all' ? colors.white : colors.primaryDark}
            />
            <Text
              style={[styles.filterButtonText, tripType === 'all' && styles.filterButtonTextActive]}>
              Todos
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {loadFailed ? (
        <LoadError what="tus viajes" onRetry={fetchTrips} />
      ) : trips.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons name="road-variant" size={64} color="#CCC" />
          <Text style={styles.emptyText}>No hay viajes</Text>
          <Text style={styles.emptySubtext}>
            {tripType === 'created'
              ? 'Aún no has creado ningún viaje'
              : tripType === 'joined'
                ? 'Aún no te has unido a ningún viaje'
                : 'No tienes viajes registrados'}
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {(() => {
            if (tripType !== 'joined') {
              return trips.map(trip => (
                <MyTripItem
                  key={trip.id}
                  trip={trip}
                  profileId={profile?.id}
                  onPress={handleTripPress}
                  onManageRequests={handleManageRequests}
                  convertTripToRide={convertTripToRide}
                />
              ));
            }

            const now = new Date();
            const accepted = trips.filter(t => {
              const myReq = t.requests?.find(r => r.passengerId === profile?.id);
              return myReq?.status === 'ACCEPTED' && new Date(t.departureTime) >= now;
            });
            const pending = trips.filter(t => {
              const myReq = t.requests?.find(r => r.passengerId === profile?.id);
              return myReq?.status === 'PENDING' && new Date(t.departureTime) >= now;
            });
            const rejected = trips.filter(t => {
              const myReq = t.requests?.find(r => r.passengerId === profile?.id);
              return myReq?.status === 'REJECTED' && new Date(t.departureTime) >= now;
            });
            const expired = trips.filter(t => new Date(t.departureTime) < now);

            return (
              <>
                {accepted.length > 0 && (
                  <>
                    <TripSectionHeader
                      title="Reservas Aceptadas"
                      iconName="check-decagram"
                      iconColor={colors.primary}
                    />
                    {accepted.map(trip => (
                      <MyTripItem
                        key={trip.id}
                        trip={trip}
                        profileId={profile?.id}
                        onPress={handleTripPress}
                        convertTripToRide={convertTripToRide}
                      />
                    ))}
                  </>
                )}

                {pending.length > 0 && (
                  <>
                    <TripSectionHeader
                      title="Solicitudes Pendientes"
                      iconName="clock-outline"
                      iconColor="#FBC02D"
                      style={{ marginTop: accepted.length > 0 ? 32 : 16 }}
                    />
                    {pending.map(trip => (
                      <MyTripItem
                        key={trip.id}
                        trip={trip}
                        profileId={profile?.id}
                        onPress={handleTripPress}
                        convertTripToRide={convertTripToRide}
                      />
                    ))}
                  </>
                )}

                {(rejected.length > 0 || expired.length > 0) && (
                  <>
                    <TripSectionHeader
                      title="Historial y Otros"
                      iconName="history"
                      iconColor="#666"
                      style={{ marginTop: (accepted.length > 0 || pending.length > 0) ? 32 : 16 }}
                    />
                    {[...rejected, ...expired].map(trip => (
                      <MyTripItem
                        key={trip.id}
                        trip={trip}
                        profileId={profile?.id}
                        onPress={handleTripPress}
                        convertTripToRide={convertTripToRide}
                      />
                    ))}
                  </>
                )}
              </>
            );
          })()}
        </ScrollView>
      )}

      {/* Error Modal */}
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
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    paddingBottom: 70,
  },
  filterContainer: {
    padding: 16,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  filterButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  filterButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  filterButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  filterButtonTextActive: {
    color: colors.white,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: colors.black,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.black,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
});

