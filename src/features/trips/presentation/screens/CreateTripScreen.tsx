import React, { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { valley } from '../../../../config/colors';
import { RideStackParamList } from '../../../../navigation/types';
import { useHideNavbar } from '../../../../hooks/useHideNavbar';
import { useAuthStore } from '../../../../features/auth/presentation/store/auth.store';
import { SuccessModal } from '../../../../components/modals/SuccessModal';
import { ErrorModal } from '../../../../components/modals/ErrorModal';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { cleanPriceInput, parsePrice } from '../../../../core/utils/price';
import { Button } from '../../../../components/ui/Button';
import { Text } from '../../../../components/ui/Text';
import { TextField } from '../../../../components/ui/TextField';
import { nextHalfHour } from '../../utils/trip-format';
import { useTripStore } from '../store/trip.store';
import { RouteInputs } from '../components/RouteInputs';
import { DepartureFields, FieldLabel, FormSection, SeatsField } from '../components/TripFields';

type CreateTripScreenNavigationProp = NativeStackNavigationProp<RideStackParamList, 'CreateTrip'>;

const VEHICLE_COLORS = [
  { name: 'Blanco', color: '#FFFFFF' },
  { name: 'Negro', color: '#222222' },
  { name: 'Gris', color: '#6B7280' },
  { name: 'Rojo', color: '#C62F22' },
  { name: 'Azul', color: '#3B82F6' },
  { name: 'Verde', color: '#22C55E' },
  { name: 'Amarillo', color: '#EAB308' },
  { name: 'Naranja', color: '#F97316' },
  { name: 'Plata', color: '#C0C0C0' },
  { name: 'Café', color: '#92400E' },
];

export const CreateTripScreen = () => {
  const navigation = useNavigation<CreateTripScreenNavigationProp>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { user: profile } = useAuthStore();
  const { createTrip } = useTripStore();
  const [loading, setLoading] = useState(false);
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [departure, setDeparture] = useState(() => nextHalfHour());
  const [availableSeats, setAvailableSeats] = useState(0);
  const [priceValue, setPriceValue] = useState('');
  const [notes, setNotes] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleColor, setVehicleColor] = useState(VEHICLE_COLORS[0].name);
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useHideNavbar(true);

  // The car and phone rarely change: start with the ones from the last trip.
  const lastRideKey = profile?.id ? `camplus:last-ride:${profile.id}` : null;
  useEffect(() => {
    if (!lastRideKey) {return;}
    AsyncStorage.getItem(lastRideKey)
      .then(saved => {
        if (!saved) {return;}
        const last = JSON.parse(saved);
        setVehicleModel(current => current || last.model || '');
        setVehiclePlate(current => current || last.plate || '');
        setContactPhone(current => current || last.phone || '');
        const color = VEHICLE_COLORS.find(c => c.name === last.color);
        if (color) {setVehicleColor(color.name);}
      })
      .catch(() => {});
  }, [lastRideKey]);

  const validateForm = (): boolean => {
    if (!origin.trim()) {
      setErrorMessage('Escribe desde dónde sales');
      return false;
    }
    if (!destination.trim()) {
      setErrorMessage('Escribe a dónde vas');
      return false;
    }
    if (availableSeats < 1) {
      setErrorMessage('Elige al menos 1 puesto');
      return false;
    }
    if (vehicleModel.trim().length < 2) {
      setErrorMessage('Escribe el modelo del auto para que te reconozcan');
      return false;
    }
    if (contactPhone.replace(/\D/g, '').length < 9) {
      setErrorMessage('Escribe un teléfono válido para que te puedan contactar');
      return false;
    }
    if (departure <= new Date()) {
      setErrorMessage('La salida tiene que ser más tarde que ahora');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);
      await createTrip({
        origin,
        destination,
        departureTime: departure.toISOString(),
        availableSeats,
        notes: notes || undefined,
        price: parsePrice(priceValue) || undefined,
        contactPhone: contactPhone.trim(),
        vehicle: { model: vehicleModel, color: vehicleColor, plate: vehiclePlate },
      });
      if (lastRideKey) {
        AsyncStorage.setItem(
          lastRideKey,
          JSON.stringify({ model: vehicleModel.trim(), color: vehicleColor, plate: vehiclePlate.trim(), phone: contactPhone.trim() }),
        ).catch(() => {});
      }
      setShowSuccessModal(true);
    } catch (error: any) {
      console.error('Error creating trip:', error);
      setErrorMessage(
        error.response?.data?.message || error.message || 'No se pudo crear el viaje. Intenta nuevamente.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Crear viaje" onBack={() => navigation.goBack()} />

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {/* The light of the map is the one at the chosen hour. */}
          <RouteInputs
            width={width}
            date={departure}
            origin={origin}
            destination={destination}
            onOrigin={setOrigin}
            onDestination={setDestination}
            originPlaceholder="¿Desde dónde sales?"
            destinationPlaceholder="¿A dónde vas?"
            drive={0}
          />

          <View style={styles.form}>
            <FormSection title="Cuándo sales">
              <DepartureFields value={departure} onChange={setDeparture} />
            </FormSection>

            <FormSection title="Puestos libres">
              <SeatsField value={availableSeats} min={0} onChange={setAvailableSeats} />
            </FormSection>

            <FormSection title="Precio por persona" hint="Déjalo vacío si es un aporte voluntario.">
              <TextField
                icon="currency-usd"
                placeholder="0.00"
                accessibilityLabel="Precio por persona en dólares"
                value={priceValue}
                onChangeText={text => {
                  const cleaned = cleanPriceInput(text);
                  if (cleaned !== null) {setPriceValue(cleaned);}
                }}
                keyboardType="decimal-pad"
              />
            </FormSection>

            <FormSection
              title="Tu auto"
              hint="El auto y la placa solo los ve quien aceptes. El teléfono sirve para coordinar y se puede usar antes.">
              <FieldLabel>Modelo</FieldLabel>
              <TextField placeholder="Ej. Nissan Versa 2020" accessibilityLabel="Modelo del auto" value={vehicleModel} maxLength={60} onChangeText={setVehicleModel} />
              <FieldLabel>Color</FieldLabel>
              <View style={styles.colors}>
                {VEHICLE_COLORS.map(c => {
                  const selected = c.name === vehicleColor;
                  return (
                    <TouchableOpacity
                      key={c.name}
                      style={[styles.color, selected && styles.colorSelected]}
                      onPress={() => setVehicleColor(c.name)}
                      activeOpacity={0.8}
                      accessibilityRole="button"
                      accessibilityLabel={`Color ${c.name.toLowerCase()}`}
                      accessibilityState={{ selected }}>
                      <View style={[styles.swatch, { backgroundColor: c.color }]} />
                      <Text style={[styles.colorText, selected && styles.colorTextSelected]}>{c.name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <FieldLabel>Placa (opcional)</FieldLabel>
              <TextField
                placeholder="ABC-1234"
                accessibilityLabel="Placa"
                value={vehiclePlate}
                maxLength={12}
                onChangeText={text => setVehiclePlate(text.toUpperCase())}
                autoCapitalize="characters"
                autoCorrect={false}
              />
              <FieldLabel>Teléfono de contacto</FieldLabel>
              <TextField placeholder="Ej. 099 999 9999" accessibilityLabel="Teléfono de contacto" value={contactPhone} onChangeText={setContactPhone} keyboardType="phone-pad" />
            </FormSection>

            <FormSection title="Notas (opcional)">
              <TextField
                placeholder="Punto de encuentro, equipaje, paradas..."
                accessibilityLabel="Notas"
                value={notes}
                onChangeText={setNotes}
                maxLength={300}
                multiline
              />
            </FormSection>

            <View style={styles.buttons}>
              <Button label="Cancelar" variant="secondary" onPress={() => navigation.goBack()} style={styles.flex} />
              <Button label="Publicar viaje" onPress={handleSubmit} loading={loading} style={styles.main} />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <SuccessModal
        visible={showSuccessModal}
        title="Tu viaje ya está publicado"
        message="Te avisaremos cuando alguien pida un puesto."
        onClose={() => {
          setShowSuccessModal(false);
          navigation.popTo('RidesList', { initialTab: 'offer' });
        }}
        icon="check-circle"
      />

      <ErrorModal visible={!!errorMessage} message={errorMessage} onClose={() => setErrorMessage('')} />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: valley.papel },
  form: { padding: 20, paddingTop: 26, gap: 30 },
  colors: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  color: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 10, paddingRight: 14, borderRadius: 6, backgroundColor: '#FFFFFF' },
  colorSelected: { backgroundColor: valley.selva, borderTopRightRadius: 22 },
  swatch: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: '#A9B8B0' },
  colorText: { fontSize: 14, fontWeight: '600', color: valley.tinta },
  colorTextSelected: { color: '#FFFFFF' },
  buttons: { flexDirection: 'row', gap: 10 },
  main: { flex: 1.6 },
});
