import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors, valley } from '../../../../config/colors';
import { AVAILABLE_INTERESTS, MAX_INTERESTS } from '../../../../config/interests';
import { useAuthStore } from '../../../../store';
import { useEventStore } from '../../../events/presentation/store/event.store';
import { useEstablishmentStore } from '../../../establishments/presentation/store/establishment.store';
import { Establishment } from '../../../establishments/domain/entities/establishment.entity';
import { useScheduleStore } from '../../../schedule/presentation/store/schedule.store';
import { ClassFormModal } from '../../../schedule/presentation/components/ClassFormModal';
import { isoDay } from '../../../schedule/utils/schedule.utils';
import { DayOfWeek } from '../../../schedule/domain/entities/class-session.entity';
import { requestNotificationPermission } from '../../../../services/notificationService';
import { benefitsForYou, eventsForYou, formatEventDate } from '../../utils/personalize';
import { markSetupDone } from '../../utils/setup-storage';
import { productAnalytics } from '../../../../services/product-analytics';
import { ChoiceChip } from '../../../../components/ui/ChoiceChip';
import { Button } from '../../../../components/ui/Button';
import { MAX_SCALE_CONTROL, Text } from '../../../../components/ui/Text';
import { ValleyBand } from '../../../home/valley/ValleyBand';
import { INK_LIGHT, inkAt, stepHour, stepStops } from '../../../home/valley/valley-scene';

type Step = 'interests' | 'forYou' | 'schedule' | 'notify';

/**
 * First-login setup: in under a minute the student sees what CamPlus has for them
 * (the "aha" moment), loads a first class for "Mi día" and turns on reminders.
 */
export const SetupScreen: React.FC = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { user, updateProfile } = useAuthStore();
  const { events, fetchEvents } = useEventStore();
  const { establishments, fetchEstablishments, getEstablishmentsWithPromotions } = useEstablishmentStore();
  // Businesses with a running promotion, fetched on their own: they may be older than
  // the 10 newest the shared list holds.
  const [withPromotions, setWithPromotions] = useState<Establishment[]>([]);
  const { classes, saveClass, removeClass, fetchSchedule, hasLoaded } = useScheduleStore();

  // Ask for interests only if registration didn't capture them (older accounts).
  const [steps] = useState<Step[]>(() =>
    user?.interests?.length ? ['forYou', 'schedule', 'notify'] : ['interests', 'forYou', 'schedule', 'notify'],
  );
  const [index, setIndex] = useState(0);
  const [interests, setInterests] = useState<string[]>(user?.interests ?? []);
  const [loadingContent, setLoadingContent] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const stops = useMemo(() => stepStops(steps.length), [steps.length]);
  const step = steps[index];
  const firstName = (user?.name || '').split(' ')[0];
  const today = isoDay(new Date());
  const defaultDay: DayOfWeek = today === 7 ? 1 : today;

  useEffect(() => {
    Promise.all([
      fetchEvents(),
      establishments.length ? Promise.resolve() : fetchEstablishments(),
      getEstablishmentsWithPromotions().then(list => setWithPromotions(list ?? [])),
      hasLoaded ? Promise.resolve() : fetchSchedule(),
    ]).finally(() => setLoadingContent(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const forYouEvents = useMemo(() => eventsForYou(events, interests), [events, interests]);
  const forYouBenefits = useMemo(() => {
    // Promotion holders first, then the rest (featured partners are the fallback), no repeats.
    const seen = new Set<string>();
    const pool = [...withPromotions, ...establishments].filter(e => !seen.has(e.id) && !!seen.add(e.id));
    return benefitsForYou(pool, interests);
  }, [withPromotions, establishments, interests]);

  // Log each step once, as it is shown (funnel: where do students drop?).
  useEffect(() => {
    productAnalytics.track('onboarding_step', { step, step_number: index + 1, total_steps: steps.length });
  }, [step, index, steps.length]);

  const finish = async (outcome: 'completed' | 'skipped' = 'completed', notifications = false) => {
    productAnalytics.track('onboarding_complete', {
      outcome,
      last_step: step,
      classes_added: classes.length,
      notifications,
    });
    if (user?.id) {await markSetupDone(user.id);}
    navigation.goBack();
  };

  const next = async () => {
    if (step === 'interests' && interests.length) {
      setBusy(true);
      try {
        await updateProfile({ interests });
      } catch {
        // keep going: the picks still personalize this session
      }
      setBusy(false);
    }
    if (index < steps.length - 1) {setIndex(index + 1);} else {await finish();}
  };

  const enableNotifications = async () => {
    setBusy(true);
    try {
      await requestNotificationPermission();
    } catch {
      // the system prompt may be unavailable (simulator); not a blocker
    }
    setBusy(false);
    await finish('completed', true);
  };

  const toggleInterest = (interest: string) => {
    setInterests(prev =>
      prev.includes(interest)
        ? prev.filter(i => i !== interest)
        : prev.length < MAX_INTERESTS
          ? [...prev, interest]
          : prev,
    );
  };

  const renderInterests = () => (
    <>
      <Text style={styles.title}>¿Qué te gusta{firstName ? `, ${firstName}` : ''}?</Text>
      <Text style={styles.subtitle}>Elige hasta {MAX_INTERESTS}. Con esto te mostramos planes y beneficios para ti.</Text>
      <View style={styles.chips}>
        {AVAILABLE_INTERESTS.map(interest => (
          <ChoiceChip key={interest} label={interest} selected={interests.includes(interest)} onPress={() => toggleInterest(interest)} />
        ))}
      </View>
    </>
  );

  const renderForYou = () => (
    <>
      <Text style={styles.title}>Esto es para ti{firstName ? `, ${firstName}` : ''}</Text>
      <Text style={styles.subtitle}>
        {interests.length
          ? `Según lo que te gusta: ${interests.slice(0, 3).join(', ')}${interests.length > 3 ? '…' : ''}.`
          : 'Lo que está pasando en tu campus.'}
      </Text>

      {loadingContent ? (
        <ActivityIndicator color={valley.selva} style={styles.loader} />
      ) : (
        <>
          <Text style={styles.groupTitle}>Planes que se vienen</Text>
          {forYouEvents.length ? (
            forYouEvents.map(({ event, matches }) => (
              <View key={event.id} style={styles.item}>
                {event.imageUrl ? (
                  <Image source={{ uri: event.imageUrl }} style={styles.itemImage} />
                ) : (
                  <View style={[styles.itemImage, { backgroundColor: valley.buganvilla }, styles.itemPlaceholder]}>
                    <MaterialCommunityIcons name="party-popper" size={26} color={colors.white} />
                  </View>
                )}
                <View style={styles.flex}>
                  <Text style={styles.itemTitle} numberOfLines={2}>{event.title}</Text>
                  <Text style={styles.itemMeta} numberOfLines={1}>{formatEventDate(event.startTime, event.isAllDay)}</Text>
                </View>
                {matches ? <Text style={styles.matchTag}>Para ti</Text> : null}
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>Pronto habrá planes nuevos. Te avisamos.</Text>
          )}

          <Text style={styles.groupTitle}>Negocios con beneficios</Text>
          {forYouBenefits.length ? (
            forYouBenefits.map(({ establishment, promotion, matches }) => (
              <View key={establishment.id} style={styles.item}>
                {establishment.imageUrl ? (
                  <Image source={{ uri: establishment.imageUrl }} style={styles.itemImage} />
                ) : (
                  <View style={[styles.itemImage, { backgroundColor: valley.cielo }, styles.itemPlaceholder]}>
                    <MaterialCommunityIcons name="store" size={26} color={valley.noche} />
                  </View>
                )}
                <View style={styles.flex}>
                  <Text style={styles.itemTitle} numberOfLines={2}>{promotion?.title || establishment.name}</Text>
                  <Text style={styles.itemMeta} numberOfLines={1}>
                    {promotion ? establishment.name : establishment.description || 'Negocio aliado'}
                  </Text>
                </View>
                {promotion?.discount ? (
                  <Text style={styles.discountTag}>-{promotion.discount}%</Text>
                ) : matches ? (
                  <Text style={styles.matchTag}>Para ti</Text>
                ) : establishment.isFeatured ? (
                  <Text style={styles.discountTag}>Destacado</Text>
                ) : null}
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>Estamos sumando negocios aliados cerca del campus.</Text>
          )}
        </>
      )}
    </>
  );

  const renderSchedule = () => (
    <>
      <Text style={styles.title}>Tu día, de un vistazo</Text>
      <Text style={styles.subtitle}>
        Agrega tus clases y en el inicio verás cuál sigue, en qué aula y cuánto falta. Te avisamos 15 min antes.
      </Text>

      {classes.length ? (
        <View style={styles.addedBox}>
          <MaterialCommunityIcons name="check-circle" size={22} color={valley.selva} />
          <Text style={styles.addedText}>
            {classes.length === 1 ? '1 clase agregada' : `${classes.length} clases agregadas`}
          </Text>
          <TouchableOpacity onPress={() => setFormOpen(true)} hitSlop={12} accessibilityRole="button">
            <Text style={styles.linkText}>Agregar otra</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <Button label="Agregar mi primera clase" icon="plus" variant="secondary" onPress={() => setFormOpen(true)} style={styles.addClass} />
      )}
    </>
  );

  const renderNotify = () => (
    <>
      <Text style={styles.title}>Solo avisos que sirven</Text>
      <Text style={styles.subtitle}>Nada de spam. Te escribimos cuando de verdad te conviene:</Text>
      {[
        { icon: 'clock-outline', color: valley.cielo, text: 'Tu clase empieza en 15 min, aula B-203' },
        { icon: 'ticket-percent-outline', color: valley.achiote, text: 'Nuevo beneficio cerca del campus' },
        { icon: 'party-popper', color: valley.maiz, text: 'Un plan que te gusta es este viernes' },
      ].map(example => (
        <View key={example.text} style={styles.exampleRow}>
          <View style={[styles.exampleIcon, { backgroundColor: example.color }]}>
            <MaterialCommunityIcons name={example.icon} size={24} color={valley.noche} />
          </View>
          <Text style={styles.exampleText}>{example.text}</Text>
        </View>
      ))}
    </>
  );

  const primaryLabel =
    step === 'interests'
      ? interests.length ? 'Continuar' : 'Elige al menos uno'
      : step === 'forYou'
        ? 'Continuar'
        : step === 'schedule'
          ? classes.length ? 'Continuar' : 'Lo haré luego'
          : 'Activar avisos';

  const primaryDisabled = busy || (step === 'interests' && !interests.length);

  const hour = stepHour(index, steps.length);
  const ink = inkAt(hour);
  const later = step === 'schedule' && !classes.length;

  return (
    <View style={styles.container}>
      <StatusBar barStyle={ink === INK_LIGHT ? 'light-content' : 'dark-content'} />

      {/* Each step moves the sun one stop. */}
      <ValleyBand top={142} bottom={366} hour={hour} stops={stops}>
        <View style={[styles.topBar, { paddingTop: insets.top + 2 }]}>
          <Text style={[styles.topText, { color: ink }]} maxFontSizeMultiplier={MAX_SCALE_CONTROL}>
            Paso {index + 1} de {steps.length}
          </Text>
          <TouchableOpacity style={styles.skip} onPress={() => finish('skipped')} hitSlop={10} accessibilityRole="button">
            <Text style={[styles.topText, { color: ink }]} maxFontSizeMultiplier={MAX_SCALE_CONTROL}>Saltar</Text>
          </TouchableOpacity>
        </View>
      </ValleyBand>

      <ScrollView key={step} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {step === 'interests' && renderInterests()}
        {step === 'forYou' && renderForYou()}
        {step === 'schedule' && renderSchedule()}
        {step === 'notify' && renderNotify()}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Button
          label={primaryLabel}
          variant={later ? 'secondary' : 'primary'}
          onPress={step === 'notify' ? enableNotifications : next}
          disabled={primaryDisabled}
          loading={busy}
        />
        {step === 'notify' ? (
          <TouchableOpacity onPress={() => finish('completed', false)} style={styles.laterButton} accessibilityRole="button">
            <Text style={styles.laterText}>Ahora no</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <ClassFormModal
        visible={formOpen}
        initial={null}
        defaultDay={defaultDay}
        existing={classes}
        onClose={() => setFormOpen(false)}
        onSave={saveClass}
        onDelete={removeClass}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: valley.papel },
  flex: { flex: 1, minWidth: 0 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22 },
  topText: { fontSize: 16, fontWeight: '700' },
  skip: { minHeight: 44, justifyContent: 'center' },

  content: { paddingHorizontal: 22, paddingTop: 24, paddingBottom: 24 },
  title: { fontSize: 32, lineHeight: 34, fontWeight: '800', color: valley.tinta, letterSpacing: -0.5 },
  subtitle: { fontSize: 16, lineHeight: 23, color: '#33413A', marginTop: 8 },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 22 },
  loader: { marginTop: 40 },
  groupTitle: { fontSize: 22, fontWeight: '800', color: valley.tinta, marginTop: 26, marginBottom: 12 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingRight: 14,
    marginBottom: 10,
    borderRadius: 4,
    borderBottomRightRadius: 28,
    backgroundColor: colors.white,
    overflow: 'hidden',
  },
  itemImage: { width: 76, minHeight: 76, alignSelf: 'stretch', backgroundColor: '#DCE6E0' },
  itemPlaceholder: { justifyContent: 'center', alignItems: 'center' },
  itemTitle: { fontSize: 16, lineHeight: 20, fontWeight: '700', color: valley.tinta },
  itemMeta: { fontSize: 14, color: '#4C5A53', marginTop: 2 },
  matchTag: {
    fontSize: 13,
    fontWeight: '700',
    color: valley.selva,
    backgroundColor: '#DCEBE3',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    overflow: 'hidden',
  },
  discountTag: {
    fontSize: 13,
    fontWeight: '800',
    color: valley.tinta,
    backgroundColor: valley.maiz,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    overflow: 'hidden',
  },
  emptyText: { fontSize: 15, lineHeight: 21, color: '#4C5A53' },

  addClass: { marginTop: 26 },
  addedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 26,
    padding: 16,
    borderRadius: 4,
    borderTopRightRadius: 28,
    backgroundColor: colors.white,
  },
  addedText: { flex: 1, fontSize: 16, fontWeight: '700', color: valley.tinta },
  linkText: { fontSize: 15, fontWeight: '700', color: valley.selva },

  exampleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 12,
    paddingRight: 14,
    borderRadius: 4,
    borderBottomRightRadius: 28,
    backgroundColor: colors.white,
    overflow: 'hidden',
  },
  exampleIcon: { width: 58, minHeight: 62, alignSelf: 'stretch', justifyContent: 'center', alignItems: 'center' },
  exampleText: { flex: 1, fontSize: 16, lineHeight: 21, fontWeight: '600', color: valley.tinta, paddingVertical: 10 },

  footer: { paddingHorizontal: 22, paddingTop: 12 },
  laterButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  laterText: { fontSize: 15, fontWeight: '700', color: valley.selva },
});
