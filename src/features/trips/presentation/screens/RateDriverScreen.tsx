import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useRoute, RouteProp, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Trip } from '../../domain/entities/trip.entity';
import { CreateRatingData } from '../../domain/repositories/trip.repository';
import { useHideNavbar } from '../../../../hooks/useHideNavbar';
import { useTripStore } from '../store/trip.store';
import { valley } from '../../../../config/colors';
import { RideStackParamList } from '../../../../navigation/types';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { Button } from '../../../../components/ui/Button';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { Text } from '../../../../components/ui/Text';
import { TextField } from '../../../../components/ui/TextField';
import { tick } from '../../../../core/utils/haptics';
import { driverRating } from '../../utils/trip-format';
import { Avatar } from '../components/Avatar';
import { showDialog } from '../../../../components/Dialog';

const LABELS = ['Muy malo', 'Malo', 'Regular', 'Bueno', 'Excelente'];

type RateDriverScreenRouteProp = RouteProp<RideStackParamList, 'RateDriver'>;
type RateDriverScreenNavigationProp = NativeStackNavigationProp<
  RideStackParamList,
  'RateDriver'
>;

export const RateDriverScreen = () => {
  const route = useRoute<RateDriverScreenRouteProp>();
  const navigation = useNavigation<RateDriverScreenNavigationProp>();
  const { tripId } = route.params;
  const { fetchTripById, rateDriver } = useTripStore();

  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  useHideNavbar(true);

  useEffect(() => {
    fetchTrip();
  }, [tripId]);

  const fetchTrip = async () => {
    try {
      setLoading(true);
      const tripData = await fetchTripById(tripId);
      setTrip(tripData);
    } catch (error: any) {
      console.error('Error fetching trip:', error);
      showDialog('No se pudo cargar el viaje', 'Revisa tu conexión e intenta de nuevo.');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const handleRatingPress = (selectedRating: number) => {
    tick();
    setRating(selectedRating);
  };

  const handleSubmit = async () => {
    if (rating === 0) {
      showDialog('Falta tu calificación', 'Toca las estrellas para elegirla.');
      return;
    }

    try {
      setSubmitting(true);
      const ratingData: CreateRatingData = {
        rating,
        comment: comment.trim() || undefined,
      };
      await rateDriver(tripId, ratingData);
      showDialog('Gracias por calificar', 'Ayudas a que otros viajen con más confianza.', [
        {
          text: 'Listo',
          onPress: () => {
            navigation.goBack();
          },
        },
      ]);
    } catch (error: any) {
      console.error('Error rating driver:', error);
      showDialog(
        'No se envió tu calificación',
        error.response?.data?.message || error.message || 'No se pudo enviar la calificación. Intenta nuevamente.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!trip) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Calificar conductor" onBack={() => navigation.goBack()} />
        {loading ? (
          <ActivityIndicator style={styles.loading} size="large" color={valley.selva} />
        ) : (
          <EmptyState icon="road-variant" title="No encontramos este viaje" />
        )}
      </View>
    );
  }

  const average = driverRating(trip);

  return (
    <View style={styles.container}>
      <ScreenHeader title="Calificar conductor" onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <View style={styles.driver}>
          <Avatar name={trip.driver.name} url={trip.driver.avatarUrl} size={64} />
          <View style={styles.driverInfo}>
            <Text style={styles.driverName}>{trip.driver.name}</Text>
            <Text style={styles.driverText}>{trip.origin} a {trip.destination}</Text>
            {trip.driver.career || average ? (
              <Text style={styles.driverText}>{[trip.driver.career, average && `calificación ${average}`].filter(Boolean).join(', ')}</Text>
            ) : null}
          </View>
        </View>

        <Text style={styles.title}>¿Cómo estuvo el viaje?</Text>
        <View style={styles.stars}>
          {LABELS.map((label, i) => (
            <TouchableOpacity
              key={label}
              accessibilityRole="button"
              accessibilityLabel={`${i + 1} ${i === 0 ? 'estrella' : 'estrellas'}, ${label.toLowerCase()}`}
              accessibilityState={{ selected: rating === i + 1 }}
              style={styles.star}
              onPress={() => handleRatingPress(i + 1)}
              activeOpacity={0.7}>
              <MaterialCommunityIcons name={i < rating ? 'star' : 'star-outline'} size={48} color={i < rating ? valley.achiote : '#7F938A'} />
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.label}>{rating > 0 ? LABELS[rating - 1] : 'Toca una estrella'}</Text>

        <Text style={styles.title}>Cuéntalo, si quieres</Text>
        <TextField
          value={comment}
          onChangeText={setComment}
          placeholder="Qué tal manejó, si fue puntual..."
          multiline
          maxLength={300}
        />

        <Button label="Enviar calificación" onPress={handleSubmit} loading={submitting} disabled={rating === 0} style={styles.submit} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: valley.papel },
  loading: { paddingVertical: 60 },
  scrollContent: { padding: 20, paddingTop: 8, paddingBottom: 48 },
  driver: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, backgroundColor: '#FFFFFF', borderRadius: 6, borderTopRightRadius: 40 },
  driverInfo: { flex: 1, gap: 2 },
  driverName: { fontSize: 21, lineHeight: 24, fontWeight: '800', color: valley.tinta },
  driverText: { fontSize: 14, lineHeight: 19, color: '#4C5A53' },
  title: { fontSize: 26, fontWeight: '800', color: valley.tinta, letterSpacing: -0.3, marginTop: 30, marginBottom: 12 },
  stars: { flexDirection: 'row', justifyContent: 'space-between' },
  star: { minWidth: 48, minHeight: 48 },
  label: { fontSize: 16, fontWeight: '700', color: valley.selva, marginTop: 8 },
  submit: { marginTop: 24 },
});
