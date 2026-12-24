import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  Modal,
  Alert,
} from 'react-native';
import { SuccessModal } from '../../../../components/modals/SuccessModal';
import { ErrorModal } from '../../../../components/modals/ErrorModal';
import { Button } from 'react-native-paper';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { EventStackParamList } from '../../../../navigation/types';
import { useEventStore } from '../store/event.store';
import { EventCategory } from '../../domain/entities/event.entity';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import * as ImagePicker from 'react-native-image-picker';
import { colors } from '../../../../config/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useHideNavbar } from '../../../../hooks/useHideNavbar';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { useReturnToTab } from '../../../../hooks/useReturnToTab';
import { cleanPriceInput, parsePrice, priceToInput } from '../../../../core/utils/price';
import { Text } from '../../../../components/ui/Text';
import { Button as SubmitButton } from '../../../../components/ui/Button';
import { TextField } from '../../../../components/ui/TextField';

type CreateEventScreenNavigationProp = NativeStackNavigationProp<EventStackParamList, 'CreateEvent'>;

const timeOf = (date: Date | null) => (date ? { hours: date.getHours(), minutes: date.getMinutes() } : null);

export const CreateEventScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<CreateEventScreenNavigationProp>();
  const { event: editing, returnTab } = useRoute<RouteProp<EventStackParamList, 'CreateEvent'>>().params ?? {};
  useReturnToTab(returnTab);
  const [title, setTitle] = useState(editing?.title ?? '');
  const [description, setDescription] = useState(editing?.description ?? '');
  const [category, setCategory] = useState<EventCategory>(editing?.category ?? EventCategory.ACADEMIC);
  const [startTime, setStartTime] = useState<Date | null>(editing ? new Date(editing.startTime) : null);
  const [endTime, setEndTime] = useState<Date | null>(editing?.endTime ? new Date(editing.endTime) : null);
  const [location, setLocation] = useState(editing?.location ?? '');
  const [price, setPrice] = useState(editing && editing.price > 0 ? priceToInput(editing.price) : '');
  const [image, setImage] = useState<{ uri: string; base64?: string; type?: string; fileName?: string } | null>(
    editing?.imageUrl ? { uri: editing.imageUrl } : null,
  );

  const { createEvent, updateEvent } = useEventStore();
  const [loading, setLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [tempDate, setTempDate] = useState(new Date());
  const [tempTime, setTempTime] = useState(() => timeOf(startTime) ?? { hours: 9, minutes: 0 });
  const [tempEndDate, setTempEndDate] = useState(new Date());
  const [tempEndTime, setTempEndTime] = useState(() => timeOf(endTime) ?? { hours: 18, minutes: 0 });

  // Ocultar el navbar en esta pantalla
  useHideNavbar(true);

  const categories = [
    { key: EventCategory.ACADEMIC, label: 'Académico' },
    { key: EventCategory.SPORTS, label: 'Deportivo' },
    { key: EventCategory.SOCIAL, label: 'Social' },
    { key: EventCategory.PRIVATE, label: 'Privado' },
    { key: EventCategory.OTHER, label: 'Otro' },
  ];

  const showError = (msg: string) => {
    setErrorMessage(msg);
    setShowErrorModal(true);
  };

  const handlePickerResult = (result: ImagePicker.ImagePickerResponse) => {
    if (result.didCancel) return;
    if (result.errorCode) {
      showError(result.errorCode === 'camera_unavailable'
        ? 'La cámara no está disponible en este dispositivo.'
        : result.errorCode === 'permission'
          ? 'CamPlus no tiene permiso para usar la cámara o la galería. Puedes activarlo en Ajustes.'
          : 'No se pudo abrir la imagen. Intenta de nuevo.');
      return;
    }
    const asset = result.assets?.[0];
    if (!asset?.uri) return;
    setImage({
      uri: asset.uri,
      base64: asset.base64 ?? undefined,
      type: asset.type ?? 'image/jpeg',
      fileName: asset.fileName ?? `image_${Date.now()}.jpg`,
    });
  };

  const handleImagePick = async () => {
    Alert.alert(
      'Seleccionar imagen',
      '¿Desde dónde deseas seleccionar la imagen?',
      [
        {
          text: 'Galería',
          onPress: async () => {
            handlePickerResult(await ImagePicker.launchImageLibrary({
              mediaType: 'photo',
              quality: 0.8,
              includeBase64: true,
            }));
          },
        },
        {
          text: 'Cámara',
          onPress: async () => {
            handlePickerResult(await ImagePicker.launchCamera({
              mediaType: 'photo',
              quality: 0.8,
              includeBase64: true,
            }));
          },
        },
        { text: 'Cancelar', style: 'cancel' },
      ]
    );
  };

  const openDatePicker = () => {
    setTempDate(startTime || new Date());
    setShowDatePicker(true);
  };

  const openTimePicker = () => {
    if (startTime) {
      setTempTime({
        hours: startTime.getHours(),
        minutes: startTime.getMinutes(),
      });
    }
    setShowTimePicker(true);
  };

  const openEndDatePicker = () => {
    setTempEndDate(endTime || new Date());
    setShowEndDatePicker(true);
  };

  const openEndTimePicker = () => {
    if (endTime) {
      setTempEndTime({
        hours: endTime.getHours(),
        minutes: endTime.getMinutes(),
      });
    }
    setShowEndTimePicker(true);
  };

  const confirmDate = () => {
    const newDate = new Date(tempDate);
    newDate.setHours(tempTime.hours);
    newDate.setMinutes(tempTime.minutes);
    newDate.setSeconds(0);
    newDate.setMilliseconds(0);
    setStartTime(newDate);
    setShowDatePicker(false);
  };

  const confirmTime = () => {
    if (startTime) {
      const newDate = new Date(startTime);
      newDate.setHours(tempTime.hours);
      newDate.setMinutes(tempTime.minutes);
      newDate.setSeconds(0);
      newDate.setMilliseconds(0);
      setStartTime(newDate);
    } else {
      const newDate = new Date();
      newDate.setHours(tempTime.hours);
      newDate.setMinutes(tempTime.minutes);
      newDate.setSeconds(0);
      newDate.setMilliseconds(0);
      setStartTime(newDate);
    }
    setShowTimePicker(false);
  };

  const confirmEndDate = () => {
    const newDate = new Date(tempEndDate);
    newDate.setHours(tempEndTime.hours);
    newDate.setMinutes(tempEndTime.minutes);
    newDate.setSeconds(0);
    newDate.setMilliseconds(0);
    setEndTime(newDate);
    setShowEndDatePicker(false);
  };

  const confirmEndTime = () => {
    if (endTime) {
      const newDate = new Date(endTime);
      newDate.setHours(tempEndTime.hours);
      newDate.setMinutes(tempEndTime.minutes);
      newDate.setSeconds(0);
      newDate.setMilliseconds(0);
      setEndTime(newDate);
    } else {
      const newDate = new Date();
      newDate.setHours(tempEndTime.hours);
      newDate.setMinutes(tempEndTime.minutes);
      newDate.setSeconds(0);
      newDate.setMilliseconds(0);
      setEndTime(newDate);
    }
    setShowEndTimePicker(false);
  };

  const adjustDate = (days: number) => {
    const newDate = new Date(tempDate);
    newDate.setDate(newDate.getDate() + days);
    if (newDate >= new Date()) {
      setTempDate(newDate);
    }
  };

  const adjustMonth = (months: number) => {
    const newDate = new Date(tempDate);
    newDate.setMonth(newDate.getMonth() + months);
    if (newDate >= new Date()) {
      setTempDate(newDate);
    }
  };

  const adjustHour = (hours: number) => {
    setTempTime((prev) => {
      let newHours = prev.hours + hours;
      if (newHours < 0) newHours = 23;
      if (newHours > 23) newHours = 0;
      return { ...prev, hours: newHours };
    });
  };

  const adjustMinute = (minutes: number) => {
    setTempTime((prev) => {
      let newMinutes = prev.minutes + minutes;
      if (newMinutes < 0) {
        newMinutes = 59;
        adjustHour(-1);
      }
      if (newMinutes > 59) {
        newMinutes = 0;
        adjustHour(1);
      }
      return { ...prev, minutes: newMinutes };
    });
  };

  const formatDateDisplay = (date: Date | null) => {
    if (!date) return '';
    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const formatTimeDisplay = (date: Date | null) => {
    if (!date) return '';
    return date.toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      showError('El nombre del evento es requerido');
      return;
    }
    if (!description.trim()) {
      showError('La descripción es requerida');
      return;
    }
    if (!startTime) {
      showError('La fecha de inicio es requerida');
      return;
    }
    // Editing an event that already started must still be possible.
    const startChanged = startTime.getTime() !== (editing ? new Date(editing.startTime).getTime() : null);
    if (startChanged && startTime <= new Date()) {
      showError('La fecha y hora de inicio ya pasaron. Elige un momento futuro.');
      return;
    }
    if (!location.trim()) {
      showError('La ubicación es requerida');
      return;
    }
    if (endTime && endTime <= startTime) {
      showError('La fecha de fin debe ser posterior a la fecha de inicio');
      return;
    }

    try {
      setLoading(true);

      const data = {
        title: title.trim(),
        description: description.trim(),
        category: category,
        startTime: startTime.toISOString(),
        endTime: endTime?.toISOString() || null,
        location: location.trim(),
        price: parsePrice(price) ?? 0,
        image: image,
      };

      if (editing) {
        if (await updateEvent(editing.id, data)) {
          navigation.goBack();
        } else {
          showError('No se guardaron los cambios. Revisa tu conexión e intenta de nuevo.');
        }
      } else if (await createEvent(data)) {
        setShowSuccessModal(true);
      } else {
        showError('No se pudo crear el evento. Intenta nuevamente.');
      }
    } catch (error: any) {
      showError('Ocurrió un error inesperado.');
    } finally {
      setLoading(false);
    }
  };

  // Same rule as the database (protect_event_review_columns).
  const backToReview = !!editing && (
    title.trim() !== editing.title
    || description.trim() !== editing.description
    || category !== editing.category
    || (image?.uri ?? null) !== editing.imageUrl
  );
  const reviewNote = !editing
    ? 'Lo revisamos antes de publicarlo para todos.'
    : !editing.isAccepted
      ? 'Sigue en revisión: todavía solo lo ves tú.'
      : backToReview
        ? 'Lo revisaremos otra vez. Mientras tanto, solo tú lo verás.'
        : 'Los cambios de fecha, hora, lugar o precio se ven al instante.';

  return (
    <View style={styles.container}>
      {/* Header */}
      <ScreenHeader title={editing ? 'Editar evento' : 'Crear evento'} onBack={() => navigation.goBack()} />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 100 },
        ]}
        showsVerticalScrollIndicator={false}>
        {/* Image Uploader */}
        <View style={styles.section}>
          <Text style={styles.label}>Imagen o banner</Text>
          <TouchableOpacity
            style={styles.imageUploadContainer}
            onPress={handleImagePick}
            accessible={!image}
            accessibilityRole="button"
            activeOpacity={0.8}>
            {image ? (
              <View style={styles.imagePreviewContainer}>
                <Image source={{ uri: image.uri }} style={styles.previewImage} />
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Quitar imagen"
                  hitSlop={8}
                  style={styles.removeImageButton}
                  onPress={() => setImage(null)}>
                  <MaterialCommunityIcons name="close" size={20} color={colors.white} />
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.imagePlaceholder}>
                <MaterialCommunityIcons
                  name="image-plus"
                  size={48}
                  color={colors.textMuted}
                />
                <Text style={styles.placeholderText}>Toca para subir una imagen</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Title */}
        <View style={styles.section}>
          <Text style={styles.label}>Nombre del evento</Text>
          <TextField
            placeholder="Ej: Conferencia de IA"
            value={title}
            onChangeText={setTitle}
          />
        </View>

        {/* Category */}
        <View style={styles.section}>
          <Text style={styles.label}>Categoría</Text>
          <TouchableOpacity
            style={styles.selectContainer}
            onPress={() => setShowCategoryModal(true)}>
            <Text
              style={[
                styles.selectText,
                !category && styles.selectPlaceholder,
              ]}>
              {categories.find((c) => c.key === category)?.label || 'Seleccionar categoría...'}
            </Text>
            <MaterialCommunityIcons name="chevron-down" size={24} color="#666" />
          </TouchableOpacity>
        </View>

        {/* Date & Time - Start */}
        <View style={styles.rowContainer}>
          <View style={[styles.section, styles.halfWidth]}>
            <Text style={styles.label}>Fecha de inicio</Text>
            <TouchableOpacity style={styles.dateTimeInput} onPress={openDatePicker}>
              <MaterialCommunityIcons name="calendar-month" size={24} color="#666" />
              <Text style={[styles.dateTimeText, !startTime && styles.placeholderText]}>
                {startTime ? formatDateDisplay(startTime) : 'DD/MM/AAAA'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.section, styles.halfWidth]}>
            <Text style={styles.label}>Hora de inicio</Text>
            <TouchableOpacity style={styles.dateTimeInput} onPress={openTimePicker}>
              <MaterialCommunityIcons name="clock-outline" size={24} color="#666" />
              <Text style={[styles.dateTimeText, !startTime && styles.placeholderText]}>
                {startTime ? formatTimeDisplay(startTime) : 'HH:MM'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Date & Time - End (Optional) */}
        <View style={styles.rowContainer}>
          <View style={[styles.section, styles.halfWidth]}>
            <Text style={styles.label}>Fecha de fin (opcional)</Text>
            <TouchableOpacity style={styles.dateTimeInput} onPress={openEndDatePicker}>
              <MaterialCommunityIcons name="calendar-month" size={24} color="#666" />
              <Text style={[styles.dateTimeText, !endTime && styles.placeholderText]}>
                {endTime ? formatDateDisplay(endTime) : 'DD/MM/AAAA'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.section, styles.halfWidth]}>
            <Text style={styles.label}>Hora de fin (opcional)</Text>
            <TouchableOpacity style={styles.dateTimeInput} onPress={openEndTimePicker}>
              <MaterialCommunityIcons name="clock-outline" size={24} color="#666" />
              <Text style={[styles.dateTimeText, !endTime && styles.placeholderText]}>
                {endTime ? formatTimeDisplay(endTime) : 'HH:MM'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Location */}
        <View style={styles.section}>
          <Text style={styles.label}>Ubicación</Text>
          <TextField
            icon="map-marker"
            placeholder="Ej: Auditorio Principal"
            value={location}
            onChangeText={setLocation}
          />
        </View>

        {/* Price */}
        <View style={styles.section}>
          <Text style={styles.label}>Precio (opcional)</Text>
          <TextField
            placeholder="0.00"
            value={price}
            onChangeText={text => {
              const cleaned = cleanPriceInput(text);
              if (cleaned !== null) {setPrice(cleaned);}
            }}
            keyboardType="decimal-pad"
            icon="currency-usd"
          />
        </View>

        {/* Description */}
        <View style={styles.section}>
          <Text style={styles.label}>Descripción detallada</Text>
          <TextField
            placeholder="Añade todos los detalles importantes sobre el evento aquí..."
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={6}
          />
        </View>
      </ScrollView>

      {/* Bottom CTA Button */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <Text style={styles.reviewNote}>{reviewNote}</Text>
        <SubmitButton label={!editing ? 'Enviar a revisión' : editing.isAccepted && backToReview ? 'Guardar y enviar a revisión' : 'Guardar'} onPress={handleSubmit} loading={loading} />
      </View>

      {/* Date Picker Modal */}
      <Modal
        visible={showDatePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowDatePicker(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Seleccionar fecha</Text>
              <TouchableOpacity
                onPress={() => setShowDatePicker(false)}
                style={styles.modalCloseButton}>
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.pickerContainer}>
              <View style={styles.pickerRow}>
                <View style={styles.pickerColumn}>
                  <Text style={styles.pickerLabel}>Día</Text>
                  <View style={styles.pickerControls}>
                    <TouchableOpacity
                      style={styles.pickerButton}
                      onPress={() => adjustDate(1)} accessibilityRole="button" accessibilityLabel="Aumentar día">
                      <MaterialCommunityIcons name="chevron-up" size={24} color={colors.primary} />
                    </TouchableOpacity>
                    <Text style={styles.pickerValue}>{tempDate.getDate()}</Text>
                    <TouchableOpacity
                      style={styles.pickerButton}
                      onPress={() => adjustDate(-1)} accessibilityRole="button" accessibilityLabel="Disminuir día">
                      <MaterialCommunityIcons name="chevron-down" size={24} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={styles.pickerColumn}>
                  <Text style={styles.pickerLabel}>Mes</Text>
                  <View style={styles.pickerControls}>
                    <TouchableOpacity
                      style={styles.pickerButton}
                      onPress={() => adjustMonth(1)} accessibilityRole="button" accessibilityLabel="Aumentar mes">
                      <MaterialCommunityIcons name="chevron-up" size={24} color={colors.primary} />
                    </TouchableOpacity>
                    <Text style={styles.pickerValue}>
                      {tempDate.toLocaleDateString('es-ES', { month: 'short' })}
                    </Text>
                    <TouchableOpacity
                      style={styles.pickerButton}
                      onPress={() => adjustMonth(-1)} accessibilityRole="button" accessibilityLabel="Disminuir mes">
                      <MaterialCommunityIcons name="chevron-down" size={24} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={styles.pickerColumn}>
                  <Text style={styles.pickerLabel}>Año</Text>
                  <View style={styles.pickerControls}>
                    <TouchableOpacity
                      style={styles.pickerButton}
                      onPress={() => adjustMonth(12)} accessibilityRole="button" accessibilityLabel="Aumentar año">
                      <MaterialCommunityIcons name="chevron-up" size={24} color={colors.primary} />
                    </TouchableOpacity>
                    <Text style={styles.pickerValue}>{tempDate.getFullYear()}</Text>
                    <TouchableOpacity
                      style={styles.pickerButton}
                      onPress={() => adjustMonth(-12)} accessibilityRole="button" accessibilityLabel="Disminuir año">
                      <MaterialCommunityIcons name="chevron-down" size={24} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
              <View style={styles.selectedDatePreview}>
                <Text style={styles.selectedDateText}>
                  {tempDate.toLocaleDateString('es-ES', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </Text>
              </View>
              <Button mode="contained" onPress={confirmDate} style={styles.confirmButton}>
                Confirmar fecha
              </Button>
            </View>
          </View>
        </View>
      </Modal>

      {/* Time Picker Modal */}
      <Modal
        visible={showTimePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowTimePicker(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Seleccionar hora</Text>
              <TouchableOpacity
                onPress={() => setShowTimePicker(false)}
                style={styles.modalCloseButton}>
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.pickerContainer}>
              <View style={styles.pickerRow}>
                <View style={styles.pickerColumn}>
                  <Text style={styles.pickerLabel}>Hora</Text>
                  <View style={styles.pickerControls}>
                    <TouchableOpacity
                      style={styles.pickerButton}
                      onPress={() => adjustHour(1)} accessibilityRole="button" accessibilityLabel="Aumentar hora">
                      <MaterialCommunityIcons name="chevron-up" size={24} color={colors.primary} />
                    </TouchableOpacity>
                    <Text style={styles.pickerValue}>
                      {tempTime.hours.toString().padStart(2, '0')}
                    </Text>
                    <TouchableOpacity
                      style={styles.pickerButton}
                      onPress={() => adjustHour(-1)} accessibilityRole="button" accessibilityLabel="Disminuir hora">
                      <MaterialCommunityIcons name="chevron-down" size={24} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={styles.pickerColumn}>
                  <Text style={styles.pickerLabel}>Minutos</Text>
                  <View style={styles.pickerControls}>
                    <TouchableOpacity
                      style={styles.pickerButton}
                      onPress={() => adjustMinute(15)} accessibilityRole="button" accessibilityLabel="Aumentar minutos">
                      <MaterialCommunityIcons name="chevron-up" size={24} color={colors.primary} />
                    </TouchableOpacity>
                    <Text style={styles.pickerValue}>
                      {tempTime.minutes.toString().padStart(2, '0')}
                    </Text>
                    <TouchableOpacity
                      style={styles.pickerButton}
                      onPress={() => adjustMinute(-15)} accessibilityRole="button" accessibilityLabel="Disminuir minutos">
                      <MaterialCommunityIcons name="chevron-down" size={24} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
              <View style={styles.selectedDatePreview}>
                <Text style={styles.selectedDateText}>
                  {tempTime.hours.toString().padStart(2, '0')}:
                  {tempTime.minutes.toString().padStart(2, '0')}
                </Text>
              </View>
              <Button mode="contained" onPress={confirmTime} style={styles.confirmButton}>
                Confirmar hora
              </Button>
            </View>
          </View>
        </View>
      </Modal>

      {/* End Date Picker Modal */}
      <Modal
        visible={showEndDatePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEndDatePicker(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Seleccionar fecha de fin</Text>
              <TouchableOpacity
                onPress={() => setShowEndDatePicker(false)}
                style={styles.modalCloseButton}>
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.pickerContainer}>
              <View style={styles.pickerRow}>
                <View style={styles.pickerColumn}>
                  <Text style={styles.pickerLabel}>Día</Text>
                  <View style={styles.pickerControls}>
                    <TouchableOpacity
                      style={styles.pickerButton}
                      onPress={() => {
                        const newDate = new Date(tempEndDate);
                        newDate.setDate(newDate.getDate() - 1);
                        if (newDate >= new Date()) {
                          setTempEndDate(newDate);
                        }
                      }} accessibilityRole="button" accessibilityLabel="Aumentar día">
                      <MaterialCommunityIcons name="chevron-up" size={24} color={colors.primary} />
                    </TouchableOpacity>
                    <Text style={styles.pickerValue}>{tempEndDate.getDate()}</Text>
                    <TouchableOpacity
                      style={styles.pickerButton}
                      onPress={() => {
                        const newDate = new Date(tempEndDate);
                        newDate.setDate(newDate.getDate() + 1);
                        setTempEndDate(newDate);
                      }} accessibilityRole="button" accessibilityLabel="Disminuir día">
                      <MaterialCommunityIcons name="chevron-down" size={24} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={styles.pickerColumn}>
                  <Text style={styles.pickerLabel}>Mes</Text>
                  <View style={styles.pickerControls}>
                    <TouchableOpacity
                      style={styles.pickerButton}
                      onPress={() => {
                        const newDate = new Date(tempEndDate);
                        newDate.setMonth(newDate.getMonth() - 1);
                        if (newDate >= new Date()) {
                          setTempEndDate(newDate);
                        }
                      }} accessibilityRole="button" accessibilityLabel="Aumentar mes">
                      <MaterialCommunityIcons name="chevron-up" size={24} color={colors.primary} />
                    </TouchableOpacity>
                    <Text style={styles.pickerValue}>
                      {tempEndDate.toLocaleDateString('es-ES', { month: 'short' })}
                    </Text>
                    <TouchableOpacity
                      style={styles.pickerButton}
                      onPress={() => {
                        const newDate = new Date(tempEndDate);
                        newDate.setMonth(newDate.getMonth() + 1);
                        setTempEndDate(newDate);
                      }} accessibilityRole="button" accessibilityLabel="Disminuir mes">
                      <MaterialCommunityIcons name="chevron-down" size={24} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={styles.pickerColumn}>
                  <Text style={styles.pickerLabel}>Año</Text>
                  <View style={styles.pickerControls}>
                    <TouchableOpacity
                      style={styles.pickerButton}
                      onPress={() => {
                        const newDate = new Date(tempEndDate);
                        newDate.setMonth(newDate.getMonth() - 12);
                        if (newDate >= new Date()) {
                          setTempEndDate(newDate);
                        }
                      }} accessibilityRole="button" accessibilityLabel="Aumentar mes">
                      <MaterialCommunityIcons name="chevron-up" size={24} color={colors.primary} />
                    </TouchableOpacity>
                    <Text style={styles.pickerValue}>{tempEndDate.getFullYear()}</Text>
                    <TouchableOpacity
                      style={styles.pickerButton}
                      onPress={() => {
                        const newDate = new Date(tempEndDate);
                        newDate.setMonth(newDate.getMonth() + 12);
                        setTempEndDate(newDate);
                      }} accessibilityRole="button" accessibilityLabel="Disminuir mes">
                      <MaterialCommunityIcons name="chevron-down" size={24} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
              <View style={styles.selectedDatePreview}>
                <Text style={styles.selectedDateText}>
                  {tempEndDate.toLocaleDateString('es-ES', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </Text>
              </View>
              <Button mode="contained" onPress={confirmEndDate} style={styles.confirmButton}>
                Confirmar fecha
              </Button>
            </View>
          </View>
        </View>
      </Modal>

      {/* End Time Picker Modal */}
      <Modal
        visible={showEndTimePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEndTimePicker(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Seleccionar hora de fin</Text>
              <TouchableOpacity
                onPress={() => setShowEndTimePicker(false)}
                style={styles.modalCloseButton}>
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.pickerContainer}>
              <View style={styles.pickerRow}>
                <View style={styles.pickerColumn}>
                  <Text style={styles.pickerLabel}>Hora</Text>
                  <View style={styles.pickerControls}>
                    <TouchableOpacity
                      style={styles.pickerButton}
                      onPress={() => {
                        setTempEndTime((prev) => {
                          let newHours = prev.hours + 1;
                          if (newHours > 23) newHours = 0;
                          return { ...prev, hours: newHours };
                        });
                      }} accessibilityRole="button" accessibilityLabel="Aumentar hora">
                      <MaterialCommunityIcons name="chevron-up" size={24} color={colors.primary} />
                    </TouchableOpacity>
                    <Text style={styles.pickerValue}>
                      {tempEndTime.hours.toString().padStart(2, '0')}
                    </Text>
                    <TouchableOpacity
                      style={styles.pickerButton}
                      onPress={() => {
                        setTempEndTime((prev) => {
                          let newHours = prev.hours - 1;
                          if (newHours < 0) newHours = 23;
                          return { ...prev, hours: newHours };
                        });
                      }} accessibilityRole="button" accessibilityLabel="Disminuir hora">
                      <MaterialCommunityIcons name="chevron-down" size={24} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={styles.pickerColumn}>
                  <Text style={styles.pickerLabel}>Minutos</Text>
                  <View style={styles.pickerControls}>
                    <TouchableOpacity
                      style={styles.pickerButton}
                      onPress={() => {
                        setTempEndTime((prev) => {
                          let newMinutes = prev.minutes + 15;
                          if (newMinutes > 59) {
                            newMinutes = 0;
                            setTempEndTime((prev) => ({ ...prev, hours: (prev.hours + 1) % 24 }));
                          }
                          return { ...prev, minutes: newMinutes };
                        });
                      }} accessibilityRole="button" accessibilityLabel="Aumentar minutos">
                      <MaterialCommunityIcons name="chevron-up" size={24} color={colors.primary} />
                    </TouchableOpacity>
                    <Text style={styles.pickerValue}>
                      {tempEndTime.minutes.toString().padStart(2, '0')}
                    </Text>
                    <TouchableOpacity
                      style={styles.pickerButton}
                      onPress={() => {
                        setTempEndTime((prev) => {
                          let newMinutes = prev.minutes - 15;
                          if (newMinutes < 0) {
                            newMinutes = 45;
                            setTempEndTime((prev) => ({ ...prev, hours: prev.hours === 0 ? 23 : prev.hours - 1 }));
                          }
                          return { ...prev, minutes: newMinutes };
                        });
                      }} accessibilityRole="button" accessibilityLabel="Disminuir minutos">
                      <MaterialCommunityIcons name="chevron-down" size={24} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
              <View style={styles.selectedDatePreview}>
                <Text style={styles.selectedDateText}>
                  {tempEndTime.hours.toString().padStart(2, '0')}:
                  {tempEndTime.minutes.toString().padStart(2, '0')}
                </Text>
              </View>
              <Button mode="contained" onPress={confirmEndTime} style={styles.confirmButton}>
                Confirmar hora
              </Button>
            </View>
          </View>
        </View>
      </Modal>

      {/* Category Modal */}
      <Modal
        visible={showCategoryModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCategoryModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Seleccionar categoría</Text>
              <TouchableOpacity onPress={() => setShowCategoryModal(false)} accessibilityRole="button" accessibilityLabel="Cerrar">
                <MaterialCommunityIcons name="close" size={24} color={colors.primaryDark} />
              </TouchableOpacity>
            </View>
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat.key}
                style={styles.modalOption}
                onPress={() => {
                  setCategory(cat.key);
                  setShowCategoryModal(false);
                }}>
                <Text style={styles.modalOptionText}>{cat.label}</Text>
                {category === cat.key && (
                  <MaterialCommunityIcons name="check" size={24} color={colors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      <SuccessModal
        visible={showSuccessModal}
        title="¡Evento enviado!"
        message="Lo verán todos cuando sea aprobado. Mientras tanto, solo tú lo ves en la lista."
        buttonText="Ver eventos"
        onClose={() => {
          setShowSuccessModal(false);
          navigation.goBack();
        }}
      />

      <ErrorModal
        visible={showErrorModal}
        title="Error"
        message={errorMessage}
        onClose={() => setShowErrorModal(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  section: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.black,
    marginBottom: 8,
  },
  imageUploadContainer: {
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#E0E0E0',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    minHeight: 160,
  },
  imagePlaceholder: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  placeholderText: {
    fontSize: 14,
    color: colors.textMuted,
  },
  imagePreviewContainer: {
    position: 'relative',
    width: '100%',
    aspectRatio: 16 / 9,
  },
  previewImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  removeImageButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    height: 56,
    paddingHorizontal: 16,
  },
  selectText: {
    fontSize: 16,
    color: colors.black,
    flex: 1,
  },
  selectPlaceholder: {
    color: colors.textMuted,
  },
  rowContainer: {
    flexDirection: 'row',
    gap: 16,
  },
  halfWidth: {
    flex: 1,
  },
  dateTimeInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    height: 56,
    paddingHorizontal: 16,
    gap: 12,
  },
  dateTimeText: {
    fontSize: 16,
    color: colors.black,
    flex: 1,
  },
  reviewNote: { fontSize: 13, color: '#5F6461', textAlign: 'center', marginBottom: 10 },
  footer: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 20,
    maxHeight: '50%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.black,
  },
  modalCloseButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  modalCancelText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  modalOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  modalOptionText: {
    fontSize: 16,
    fontWeight: '400',
    color: colors.primaryDark,
  },
  pickerContainer: {
    padding: 20,
  },
  pickerRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 24,
  },
  pickerColumn: {
    alignItems: 'center',
    flex: 1,
  },
  pickerLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
    fontWeight: '500',
    textTransform: 'uppercase',
  },
  pickerControls: {
    alignItems: 'center',
  },
  pickerButton: {
    padding: 8,
    minWidth: 48,
    alignItems: 'center',
  },
  pickerValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.black,
    marginVertical: 8,
    minHeight: 48,
    textAlign: 'center',
    lineHeight: 48,
  },
  selectedDatePreview: {
    backgroundColor: '#F5F5F5',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    alignItems: 'center',
  },
  selectedDateText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.black,
    textTransform: 'capitalize',
  },
  confirmButton: {
    backgroundColor: colors.primary,
    paddingVertical: 4,
  },
});

