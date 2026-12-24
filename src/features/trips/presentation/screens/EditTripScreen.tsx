import React, { useState, useEffect } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useRoute, RouteProp, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { valley } from '../../../../config/colors';
import { cleanPriceInput, parsePrice, priceToInput } from '../../../../core/utils/price';
import { useHideNavbar } from '../../../../hooks/useHideNavbar';
import { RideStackParamList } from '../../../../navigation/types';
import { SuccessModal } from '../../../../components/modals/SuccessModal';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { Button } from '../../../../components/ui/Button';
import { TextField } from '../../../../components/ui/TextField';
import { Trip } from '../../domain/entities/trip.entity';
import { UpdateTripData } from '../../domain/repositories/trip.repository';
import { requestsWith } from '../../utils/trip-format';
import { useTripStore } from '../store/trip.store';
import { RouteInputs } from '../components/RouteInputs';
import { DepartureFields, FormSection, SeatsField } from '../components/TripFields';
import { showDialog } from '../../../../components/Dialog';

type EditTripScreenRouteProp = RouteProp<RideStackParamList, 'EditTrip'>;
type EditTripScreenNavigationProp = NativeStackNavigationProp<RideStackParamList, 'EditTrip'>;

export const EditTripScreen = () => {
  const route = useRoute<EditTripScreenRouteProp>();
  const navigation = useNavigation<EditTripScreenNavigationProp>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { tripId } = route.params;
  const { fetchTripById, updateTrip } = useTripStore();

  const [loading, setLoading] = useState(false);
  const [loadingTrip, setLoadingTrip] = useState(true);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [formData, setFormData] = useState<UpdateTripData>({
    origin: '',
    destination: '',
    departureTime: undefined,
    availableSeats: undefined,
    price: undefined,
    notes: '',
  });
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [tellPassengers, setTellPassengers] = useState(false);
  // The typed text is kept apart from the number: "12." is a step towards "12.5".
  const [priceText, setPriceText] = useState('');

  useHideNavbar(true);

  useEffect(() => {
    fetchTrip();
  }, [tripId]);

  const fetchTrip = async () => {
    try {
      setLoadingTrip(true);
      const tripData = await fetchTripById(tripId);
      if (tripData) {
        setTrip(tripData);
        setFormData({
          origin: tripData.origin,
          destination: tripData.destination,
          departureTime: tripData.departureTime,
          availableSeats: tripData.availableSeats,
          price: tripData.price || undefined,
          notes: tripData.notes || '',
        });
        setPriceText(tripData.price ? priceToInput(tripData.price) : '');
      } else {
        throw new Error('Viaje no encontrado');
      }
    } catch (error: any) {
      console.error('Error fetching trip:', error);
      showDialog('No se pudo cargar el viaje', 'Revisa tu conexión e intenta de nuevo.');
      navigation.goBack();
    } finally {
      setLoadingTrip(false);
    }
  };

  const accepted = trip ? requestsWith(trip, 'ACCEPTED').length : 0;
  const minSeats = accepted > 0 ? 0 : 1;

  const handleInputChange = (field: keyof UpdateTripData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const validateForm = (): boolean => {
    if (!formData.origin?.trim()) {
      showDialog('Falta el origen', 'Escribe desde dónde sales.');
      return false;
    }
    if (!formData.destination?.trim()) {
      showDialog('Falta el destino', 'Escribe a dónde vas.');
      return false;
    }
    // These are the free seats: with everyone on board, none left is fine.
    if ((formData.availableSeats ?? 0) < minSeats) {
      showDialog('Faltan asientos', 'Tiene que haber al menos uno disponible.');
      return false;
    }
    if (formData.departureTime) {
      const departureDate = new Date(formData.departureTime);
      const now = new Date();
      if (departureDate <= now) {
        showDialog('Revisa la salida', 'Tiene que ser más tarde que ahora.');
        return false;
      }
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }

    // Only send fields that have been changed
    const updateData: UpdateTripData = {};
    if (formData.origin && formData.origin !== trip?.origin) {
      updateData.origin = formData.origin;
    }
    if (formData.destination && formData.destination !== trip?.destination) {
      updateData.destination = formData.destination;
    }
    if (formData.departureTime && formData.departureTime !== trip?.departureTime) {
      updateData.departureTime = formData.departureTime;
    }
    if (formData.availableSeats !== undefined && formData.availableSeats !== trip?.availableSeats) {
      updateData.availableSeats = formData.availableSeats;
    }
    if (formData.price !== (trip?.price || undefined)) {
      updateData.price = formData.price ?? null;
    }
    if (formData.notes !== (trip?.notes || '')) {
      updateData.notes = formData?.notes;
    }

    if (Object.keys(updateData).length === 0) {
      showDialog('No hay cambios para guardar');
      return;
    }

    try {
      setLoading(true);
      await updateTrip(tripId, updateData);
      // Notes and free seats don't change the trip they agreed to.
      setTellPassengers(accepted > 0 && ['origin', 'destination', 'departureTime', 'price'].some(key => key in updateData));
      setShowSuccessModal(true);
    } catch (error: any) {
      console.error('Error updating trip:', error);
      showDialog(
        'No se guardaron los cambios',
        error.response?.data?.message || error.message || 'No se pudo actualizar el viaje. Intenta nuevamente.'
      );
    } finally {
      setLoading(false);
    }
  };

  if (loadingTrip || !trip) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Editar viaje" onBack={() => navigation.goBack()} />
        {loadingTrip ? <ActivityIndicator style={styles.loading} size="large" color={valley.selva} /> : null}
      </View>
    );
  }

  const departure = new Date(formData.departureTime ?? trip.departureTime);

  return (
    <View style={styles.container}>
      <ScreenHeader title="Editar viaje" onBack={() => navigation.goBack()} />

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <RouteInputs
            width={width}
            date={departure}
            origin={formData.origin ?? ''}
            destination={formData.destination ?? ''}
            onOrigin={text => handleInputChange('origin', text)}
            onDestination={text => handleInputChange('destination', text)}
            originPlaceholder="¿Desde dónde sales?"
            destinationPlaceholder="¿A dónde vas?"
            drive={0}
          />

          <View style={styles.form}>
            <FormSection title="Cuándo sales">
              <DepartureFields value={departure} onChange={date => handleInputChange('departureTime', date.toISOString())} />
            </FormSection>

            <FormSection
              title="Puestos libres"
              hint={accepted > 0 ? `Ya aceptaste a ${accepted} ${accepted === 1 ? 'pasajero' : 'pasajeros'}.` : undefined}>
              <SeatsField
                value={formData.availableSeats ?? trip.availableSeats}
                min={minSeats}
                emptyText="Viaje lleno: nadie más puede pedir puesto."
                max={Math.max(10, trip.availableSeats)}
                onChange={seats => handleInputChange('availableSeats', seats)}
              />
            </FormSection>

            <FormSection title="Precio por persona" hint="Déjalo vacío si es un aporte voluntario.">
              <TextField
                icon="currency-usd"
                placeholder="0.00"
                accessibilityLabel="Precio por persona en dólares"
                value={priceText}
                onChangeText={text => {
                  const cleaned = cleanPriceInput(text);
                  if (cleaned === null) {return;}
                  setPriceText(cleaned);
                  handleInputChange('price', parsePrice(cleaned) || undefined);
                }}
                keyboardType="decimal-pad"
              />
            </FormSection>

            <FormSection title="Notas (opcional)">
              <TextField
                placeholder="Punto de encuentro, equipaje, paradas..."
                accessibilityLabel="Notas"
                value={formData.notes}
                onChangeText={text => handleInputChange('notes', text)}
                multiline
              />
            </FormSection>

            <Button label="Guardar cambios" onPress={handleSubmit} loading={loading} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <SuccessModal
        visible={showSuccessModal}
        title="Viaje actualizado"
        message={tellPassengers
          ? `Guardamos los cambios, pero CamPlus no avisa a ${accepted === 1 ? 'tu pasajero' : 'tus pasajeros'}. Cuéntale${accepted === 1 ? '' : 's'} qué cambió.`
          : 'Guardamos los cambios de tu viaje.'}
        buttonText="Ver viaje"
        icon="check-circle"
        onClose={() => {
          setShowSuccessModal(false);
          navigation.popTo('TripDetail', { tripId });
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: valley.papel },
  loading: { paddingVertical: 60 },
  form: { padding: 20, paddingTop: 26, gap: 30 },
});
