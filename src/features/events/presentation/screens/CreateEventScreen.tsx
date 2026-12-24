import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as ImagePicker from 'react-native-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { ErrorModal } from '../../../../components/modals/ErrorModal';
import { SuccessModal } from '../../../../components/modals/SuccessModal';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { Button } from '../../../../components/ui/Button';
import { Chip } from '../../../../components/ui/Chip';
import { FormField } from '../../../../components/ui/FormField';
import { Text } from '../../../../components/ui/Text';
import { TextField } from '../../../../components/ui/TextField';
import { valley } from '../../../../config/colors';
import { cleanPriceInput, parsePrice, priceToInput } from '../../../../core/utils/price';
import { uuid } from '../../../../core/utils/uuid';
import { useHideNavbar } from '../../../../hooks/useHideNavbar';
import { useReturnToTab } from '../../../../hooks/useReturnToTab';
import { EventStackParamList } from '../../../../navigation/types';
import { DepartureFields } from '../../../trips/presentation/components/TripFields';
import { formatTime } from '../../../trips/utils/trip-format';
import { Event, EventCategory } from '../../domain/entities/event.entity';
import { EventPoster } from '../posters/EventPoster';
import { useEventStore } from '../store/event.store';
import { EventDraft, eventProblems, moveStart, suggestedEnd, suggestedStart } from '../utils/event-draft';

/** Drawn at its size in Comunidad, where the date fits its corner, and shrunk whole. */
const POSTER_WIDTH = 296;
const POSTER_SCALE = 0.8;

const CATEGORIES = [
  { key: EventCategory.ACADEMIC, label: 'Académico' },
  { key: EventCategory.SPORTS, label: 'Deportivo' },
  { key: EventCategory.SOCIAL, label: 'Social' },
  { key: EventCategory.PRIVATE, label: 'Privado' },
  { key: EventCategory.OTHER, label: 'Otro' },
];

type Photo = { uri: string; base64?: string; type?: string; fileName?: string };

const PICKER: ImagePicker.CameraOptions = { mediaType: 'photo', quality: 0.8, includeBase64: true };

const pickerProblem = (code: ImagePicker.ErrorCode) =>
  code === 'camera_unavailable'
    ? 'La cámara no está disponible en este dispositivo.'
    : code === 'permission'
      ? 'CamPlus no tiene permiso para usar la cámara o la galería. Puedes activarlo en Ajustes.'
      : 'No pudimos abrir la imagen. Intenta de nuevo.';

/** Creates or edits an event on top of its own poster, which changes as it is filled in. */
export const CreateEventScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<EventStackParamList, 'CreateEvent'>>();
  const { event: editing, returnTab } = useRoute<RouteProp<EventStackParamList, 'CreateEvent'>>().params ?? {};
  useReturnToTab(returnTab);
  useHideNavbar(true);
  const { createEvent, updateEvent } = useEventStore();
  const scroll = useRef<ScrollView>(null);

  const [id] = useState(() => editing?.id ?? uuid());
  const [suggested] = useState(() => suggestedStart(new Date()));
  const [draft, setDraft] = useState<EventDraft>(() => ({
    title: editing?.title ?? '',
    description: editing?.description ?? '',
    location: editing?.location ?? '',
    start: editing ? new Date(editing.startTime) : null,
    end: editing?.endTime ? new Date(editing.endTime) : null,
  }));
  const [category, setCategory] = useState<EventCategory>(editing?.category ?? EventCategory.ACADEMIC);
  const [price, setPrice] = useState(editing && editing.price > 0 ? priceToInput(editing.price) : '');
  const [photo, setPhoto] = useState<Photo | null>(editing?.imageUrl ? { uri: editing.imageUrl } : null);
  // Nothing is marked as missing before trying to send it.
  const [tried, setTried] = useState(false);
  const [posterHeight, setPosterHeight] = useState(408);
  const [saving, setSaving] = useState(false);
  const [sent, setSent] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const set = (change: Partial<EventDraft>) => setDraft(prev => ({ ...prev, ...change }));
  const problemsNow = () => eventProblems(draft, editing ? new Date(editing.startTime) : null, new Date());
  const problems = tried ? problemsNow() : {};

  const applyPicked = (result: ImagePicker.ImagePickerResponse) => {
    if (result.didCancel) {return;}
    if (result.errorCode) {
      setFailure(pickerProblem(result.errorCode));
      return;
    }
    const asset = result.assets?.[0];
    if (!asset?.uri) {return;}
    setPhoto({
      uri: asset.uri,
      base64: asset.base64 ?? undefined,
      type: asset.type ?? 'image/jpeg',
      fileName: asset.fileName ?? `image_${Date.now()}.jpg`,
    });
  };

  const save = async () => {
    setTried(true);
    const found = problemsNow();
    if (Object.keys(found).length > 0 || !draft.start) {
      // Everything but the place and the description is at the top.
      if (found.title || found.start || found.end) {scroll.current?.scrollTo({ y: 330, animated: true });}
      return;
    }
    const data = {
      title: draft.title.trim(),
      description: draft.description.trim(),
      category,
      startTime: draft.start.toISOString(),
      endTime: draft.end?.toISOString() ?? null,
      location: draft.location.trim(),
      price: parsePrice(price) ?? 0,
      image: photo,
    };
    setSaving(true);
    const saved = editing ? await updateEvent(editing.id, data) : await createEvent({ id, ...data });
    setSaving(false);
    if (!saved) {
      setFailure(useEventStore.getState().error === 'No se pudo subir la foto.'
        ? 'No pudimos subir la foto. Intenta de nuevo o quítala.'
        : editing ? 'No guardamos los cambios. Revisa tu conexión e intenta de nuevo.' : 'No pudimos enviar el evento. Revisa tu conexión e intenta de nuevo.');
    } else if (editing) {
      navigation.goBack();
    } else {
      setSent(true);
    }
  };

  // Same rule as the database (protect_event_review_columns).
  const backToReview = !!editing && (
    draft.title.trim() !== editing.title
    || draft.description.trim() !== editing.description
    || category !== editing.category
    || (photo?.uri ?? null) !== editing.imageUrl
  );
  const reviewNote = !editing
    ? 'Lo revisamos antes de publicarlo para todos.'
    : !editing.isAccepted
      ? 'Sigue en revisión: todavía solo lo ves tú.'
      : backToReview
        ? 'Lo revisaremos otra vez. Mientras tanto, solo tú lo verás.'
        : 'Los cambios de fecha, hora, lugar o precio se ven al instante.';

  const label = CATEGORIES.find(c => c.key === category)?.label;
  const poster = {
    id,
    title: draft.title.trim() || 'Tu evento',
    startTime: draft.start?.toISOString() ?? '',
    imageUrl: photo?.uri ?? null,
    isAccepted: true,
    isFeatured: false,
  } as Event;

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title={editing ? 'Editar evento' : 'Crear evento'} onBack={() => navigation.goBack()} />

      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.preview} accessible accessibilityRole="image" accessibilityLabel="Así se verá el cartel de tu evento">
          <View
            style={[styles.tilt, { marginBottom: -posterHeight * (1 - POSTER_SCALE) }]}
            onLayout={e => setPosterHeight(e.nativeEvent.layout.height)}>
            <EventPoster
              event={poster}
              width={POSTER_WIDTH}
              details={[label, draft.start && formatTime(draft.start), draft.location.trim()].filter(Boolean).join(', ')}
            />
          </View>
        </View>
        <View style={styles.photoRow}>
          <PhotoButton icon="image-outline" label="Galería" onPress={async () => applyPicked(await ImagePicker.launchImageLibrary(PICKER))} />
          <PhotoButton icon="camera-outline" label="Cámara" onPress={async () => applyPicked(await ImagePicker.launchCamera(PICKER))} />
          {photo ? <PhotoButton icon="close" label="Quitar foto" onPress={() => setPhoto(null)} /> : null}
        </View>
        <Text style={styles.photoHint}>{photo ? 'Tu foto va en el cartel.' : 'Sin foto, el cartel lleva este dibujo.'}</Text>

        <FormField label="Nombre del evento" error={problems.title}>
          <TextField placeholder="Ej. Conferencia de IA" accessibilityLabel="Nombre del evento" value={draft.title} onChangeText={title => set({ title })} invalid={!!problems.title} />
        </FormField>

        <FormField label="Tipo">
          <View style={styles.chips}>
            {CATEGORIES.map(c => <Chip key={c.key} label={c.label} selected={category === c.key} onPress={() => setCategory(c.key)} />)}
          </View>
        </FormField>

        <FormField label="Empieza" error={problems.start}>
          <DepartureFields value={draft.start} suggested={suggested} onChange={start => setDraft(prev => moveStart(prev, start))} verb="empieza" />
        </FormField>

        {draft.end ? (
          <FormField label="Termina" error={problems.end}>
            <DepartureFields value={draft.end} onChange={end => set({ end })} verb="termina" />
            <TouchableOpacity style={styles.link} onPress={() => set({ end: null })} accessibilityRole="button">
              <Text style={styles.linkText}>Quitar la hora de fin</Text>
            </TouchableOpacity>
          </FormField>
        ) : (
          <TouchableOpacity
            style={[styles.link, styles.addEnd]}
            onPress={() => set({ end: suggestedEnd(draft.start ?? suggested) })}
            accessibilityRole="button"
            accessibilityLabel="Agregar hora de fin">
            <MaterialCommunityIcons name="plus" size={20} color={valley.selva} />
            <Text style={styles.linkText}>Agregar hora de fin</Text>
          </TouchableOpacity>
        )}

        <FormField label="Dónde" error={problems.location}>
          <TextField icon="map-marker-outline" placeholder="Ej. Auditorio principal" accessibilityLabel="Dónde" value={draft.location} onChangeText={location => set({ location })} invalid={!!problems.location} />
        </FormField>

        <FormField label="Precio de la entrada" hint="Déjalo vacío si es gratis.">
          <TextField
            icon="currency-usd"
            placeholder="0.00"
            accessibilityLabel="Precio de la entrada"
            keyboardType="decimal-pad"
            value={price}
            onChangeText={text => {
              const cleaned = cleanPriceInput(text);
              if (cleaned !== null) {setPrice(cleaned);}
            }}
          />
        </FormField>

        <FormField label="De qué se trata" error={problems.description}>
          <TextField
            placeholder="Quién participa, qué llevar, cómo inscribirse"
            accessibilityLabel="De qué se trata"
            value={draft.description}
            onChangeText={description => set({ description })}
            invalid={!!problems.description}
            multiline
          />
        </FormField>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 10 }]}>
        {Object.keys(problems).length > 0
          ? <Text style={styles.missing} accessibilityRole="alert">Revisa lo marcado en rojo.</Text>
          : <Text style={styles.note}>{reviewNote}</Text>}
        <Button
          label={!editing ? 'Enviar a revisión' : editing.isAccepted && backToReview ? 'Guardar y enviar a revisión' : 'Guardar'}
          onPress={save}
          loading={saving}
        />
      </View>

      <SuccessModal
        visible={sent}
        title="¡Evento enviado!"
        message="Lo verán todos cuando lo aprobemos. Mientras tanto, solo tú lo ves en la lista."
        buttonText="Ver eventos"
        onClose={() => {
          setSent(false);
          navigation.goBack();
        }}
      />
      <ErrorModal visible={!!failure} message={failure ?? ''} onClose={() => setFailure(null)} />
    </KeyboardAvoidingView>
  );
};

const PhotoButton: React.FC<{ icon: string; label: string; onPress: () => void }> = ({ icon, label, onPress }) => (
  <TouchableOpacity style={styles.photoButton} onPress={onPress} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel={label}>
    <MaterialCommunityIcons name={icon} size={20} color={valley.tinta} />
    <Text style={styles.photoText}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: valley.papel },
  content: { paddingHorizontal: 20, paddingBottom: 8 },
  preview: { alignItems: 'center', paddingTop: 14, paddingBottom: 20 },
  tilt: {
    transform: [{ scale: POSTER_SCALE }, { rotate: '-2deg' }],
    transformOrigin: 'top',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 14,
  },
  photoRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  photoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 46,
    paddingHorizontal: 14,
    borderRadius: 4,
    borderTopRightRadius: 22,
    backgroundColor: valley.maiz,
  },
  photoText: { fontSize: 16, fontWeight: '700', color: valley.tinta },
  photoHint: { fontSize: 14, color: '#4C5A53', textAlign: 'center', marginTop: 8, marginBottom: 22 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  link: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, minHeight: 44 },
  linkText: { fontSize: 16, fontWeight: '700', color: valley.selva },
  addEnd: { marginTop: -8, marginBottom: 14 },
  footer: { paddingHorizontal: 20, paddingTop: 10 },
  note: { fontSize: 14, lineHeight: 19, color: '#33413A', marginBottom: 8 },
  missing: { fontSize: 15, lineHeight: 19, fontWeight: '600', color: '#B42318', marginBottom: 8 },
});
