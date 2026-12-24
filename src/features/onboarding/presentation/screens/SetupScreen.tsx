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
import { colors } from '../../../../config/colors';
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
import { Text } from '../../../../components/ui/Text';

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

  const toggleInterest = (interest: string) =>
    setInterests(prev =>
      prev.includes(interest)
        ? prev.filter(i => i !== interest)
        : prev.length < MAX_INTERESTS
          ? [...prev, interest]
          : prev,
    );

  const renderInterests = () => (
    <>
      <Text style={styles.kicker}>PASO {index + 1} DE {steps.length}</Text>
      <Text style={styles.title}>¿Qué te gusta, {firstName || 'crack'}?</Text>
      <Text style={styles.subtitle}>Elige hasta {MAX_INTERESTS}. Con esto te mostramos planes y beneficios para ti.</Text>
      <View style={styles.chips}>
        {AVAILABLE_INTERESTS.map(interest => {
          const selected = interests.includes(interest);
          return (
            <TouchableOpacity
              key={interest}
              style={[styles.chip, selected && styles.chipSelected]}
              onPress={() => toggleInterest(interest)}
              activeOpacity={0.8}>
              {selected ? <MaterialCommunityIcons name="check" size={14} color={colors.white} /> : null}
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{interest}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </>
  );

  const renderForYou = () => (
    <>
      <Text style={styles.kicker}>PASO {index + 1} DE {steps.length}</Text>
      <Text style={styles.title}>Esto es para ti{firstName ? `, ${firstName}` : ''}</Text>
      <Text style={styles.subtitle}>
        {interests.length
          ? `Según lo que te gusta: ${interests.slice(0, 3).join(', ')}${interests.length > 3 ? '…' : ''}.`
          : 'Lo que está pasando en tu campus.'}
      </Text>

      {loadingContent ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : (
        <>
          <Text style={styles.groupTitle}>Planes que se vienen</Text>
          {forYouEvents.length ? (
            forYouEvents.map(({ event, matches }) => (
              <View key={event.id} style={styles.item}>
                {event.imageUrl ? (
                  <Image source={{ uri: event.imageUrl }} style={styles.itemImage} />
                ) : (
                  <View style={[styles.itemImage, styles.itemPlaceholder]}>
                    <MaterialCommunityIcons name="party-popper" size={22} color={colors.primary} />
                  </View>
                )}
                <View style={styles.flex}>
                  <Text style={styles.itemTitle} numberOfLines={1}>{event.title}</Text>
                  <Text style={styles.itemMeta} numberOfLines={1}>{formatEventDate(event.startTime)}</Text>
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
                  <View style={[styles.itemImage, styles.itemPlaceholder]}>
                    <MaterialCommunityIcons name="store" size={22} color={colors.primary} />
                  </View>
                )}
                <View style={styles.flex}>
                  <Text style={styles.itemTitle} numberOfLines={1}>{promotion?.title || establishment.name}</Text>
                  <Text style={styles.itemMeta} numberOfLines={1}>
                    {promotion ? establishment.name : establishment.description || 'Negocio aliado'}
                  </Text>
                </View>
                {promotion?.discount ? (
                  <Text style={styles.discountTag}>-{promotion.discount}%</Text>
                ) : matches ? (
                  <Text style={styles.matchTag}>Para ti</Text>
                ) : establishment.isFeatured ? (
                  <Text style={styles.discountTag}>★</Text>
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
      <Text style={styles.kicker}>PASO {index + 1} DE {steps.length}</Text>
      <View style={styles.bigIcon}>
        <MaterialCommunityIcons name="calendar-clock" size={40} color={colors.primary} />
      </View>
      <Text style={styles.title}>Tu día, de un vistazo</Text>
      <Text style={styles.subtitle}>
        Agrega tus clases y en el inicio verás cuál sigue, en qué aula y cuánto falta. Te avisamos 15 min antes.
      </Text>

      {classes.length ? (
        <View style={styles.addedBox}>
          <MaterialCommunityIcons name="check-circle" size={22} color={colors.success} />
          <Text style={styles.addedText}>
            {classes.length === 1 ? '1 clase agregada' : `${classes.length} clases agregadas`}
          </Text>
          <TouchableOpacity onPress={() => setFormOpen(true)} hitSlop={8}>
            <Text style={styles.linkText}>Agregar otra</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity style={styles.outlineButton} onPress={() => setFormOpen(true)} activeOpacity={0.85}>
          <MaterialCommunityIcons name="plus" size={20} color={colors.primary} />
          <Text style={styles.outlineButtonText}>Agregar mi primera clase</Text>
        </TouchableOpacity>
      )}
    </>
  );

  const renderNotify = () => (
    <>
      <Text style={styles.kicker}>PASO {index + 1} DE {steps.length}</Text>
      <View style={styles.bigIcon}>
        <MaterialCommunityIcons name="bell-ring-outline" size={40} color={colors.primary} />
      </View>
      <Text style={styles.title}>Solo avisos que sirven</Text>
      <Text style={styles.subtitle}>Nada de spam. Te escribimos cuando de verdad te conviene:</Text>
      {[
        { icon: 'clock-outline', text: 'Tu clase empieza en 15 min, aula B-203' },
        { icon: 'ticket-percent-outline', text: 'Nuevo beneficio cerca del campus' },
        { icon: 'party-popper', text: 'Un plan que te gusta es este viernes' },
      ].map(example => (
        <View key={example.text} style={styles.exampleRow}>
          <View style={styles.exampleIcon}>
            <MaterialCommunityIcons name={example.icon} size={18} color={colors.primary} />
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
        ? '¡Me gusta, sigamos!'
        : step === 'schedule'
          ? classes.length ? 'Continuar' : 'Lo haré luego'
          : 'Activar avisos';

  const primaryDisabled = busy || (step === 'interests' && !interests.length);

  return (
    <View style={[styles.container, { paddingTop: insets.top + 12 }]}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.topBar}>
        <View style={styles.progress}>
          {steps.map((s, i) => (
            <View key={s} style={[styles.progressSegment, i <= index && styles.progressSegmentActive]} />
          ))}
        </View>
        <TouchableOpacity onPress={() => finish('skipped')} hitSlop={10}>
          <Text style={styles.skip}>Saltar</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {step === 'interests' && renderInterests()}
        {step === 'forYou' && renderForYou()}
        {step === 'schedule' && renderSchedule()}
        {step === 'notify' && renderNotify()}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <TouchableOpacity
          style={[
            styles.primaryButton,
            step === 'schedule' && !classes.length && styles.secondaryButton,
            primaryDisabled && styles.buttonDisabled,
          ]}
          onPress={step === 'notify' ? enableNotifications : next}
          disabled={primaryDisabled}
          activeOpacity={0.85}>
          {busy ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={[styles.primaryText, step === 'schedule' && !classes.length && styles.secondaryText]}>
              {primaryLabel}
            </Text>
          )}
        </TouchableOpacity>
        {step === 'notify' ? (
          <TouchableOpacity onPress={() => finish('completed', false)} hitSlop={8} style={styles.laterButton}>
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
  container: { flex: 1, backgroundColor: '#F6F8F7' },
  flex: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 24, marginBottom: 8 },
  progress: { flex: 1, flexDirection: 'row', gap: 6 },
  progressSegment: { flex: 1, height: 5, borderRadius: 3, backgroundColor: '#DDE3DF' },
  progressSegmentActive: { backgroundColor: colors.primary },
  skip: { fontSize: 14, fontWeight: '600', color: '#6B6F6C' },

  content: { paddingHorizontal: 24, paddingTop: 20, paddingBottom: 24 },
  kicker: { fontSize: 12, fontWeight: '800', color: colors.primary, letterSpacing: 0.8, marginBottom: 8 },
  title: { fontSize: 28, fontWeight: '800', color: colors.primaryDark, lineHeight: 34 },
  subtitle: { fontSize: 15, color: '#5F6461', marginTop: 8, lineHeight: 21 },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 24 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: '#E1E6E3',
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.primaryDark },
  chipTextSelected: { color: colors.white },

  loader: { marginTop: 40 },
  groupTitle: { fontSize: 16, fontWeight: '800', color: colors.primaryDark, marginTop: 24, marginBottom: 10 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 10,
    marginBottom: 8,
  },
  itemImage: { width: 52, height: 52, borderRadius: 12, backgroundColor: '#EEF2EF' },
  itemPlaceholder: { justifyContent: 'center', alignItems: 'center' },
  itemTitle: { fontSize: 15, fontWeight: '700', color: colors.primaryDark },
  itemMeta: { fontSize: 13, color: '#6B6F6C', marginTop: 2 },
  matchTag: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primary,
    backgroundColor: `${colors.primary}14`,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    overflow: 'hidden',
  },
  discountTag: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primaryDark,
    backgroundColor: colors.accent,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    overflow: 'hidden',
  },
  emptyText: { fontSize: 14, color: colors.textMuted },

  bigIcon: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: `${colors.primary}14`,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 12,
  },
  outlineButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 28,
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}08`,
  },
  outlineButtonText: { fontSize: 16, fontWeight: '700', color: colors.primary },
  addedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 28,
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.white,
  },
  addedText: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.primaryDark },
  linkText: { fontSize: 14, fontWeight: '700', color: colors.primary },

  exampleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: 14,
    padding: 12,
    marginTop: 10,
  },
  exampleIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: `${colors.primary}14`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  exampleText: { flex: 1, fontSize: 14, color: colors.primaryDark },

  footer: { paddingHorizontal: 24, paddingTop: 12 },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
  },
  secondaryButton: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: '#D5DCD8' },
  buttonDisabled: { opacity: 0.5 },
  primaryText: { fontSize: 16, fontWeight: '700', color: colors.white },
  secondaryText: { color: colors.primaryDark },
  laterButton: { alignItems: 'center', paddingTop: 14 },
  laterText: { fontSize: 14, fontWeight: '600', color: '#6B6F6C' },
});
