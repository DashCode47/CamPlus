import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  ScrollView,
  Switch,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../../../config/colors';
import { FONT_FAMILY } from '../../../../config/globalStyles';
import { PlanCategory } from '../../domain/entities/plan.entity';
import { usePlanStore } from '../store/plan.store';
import { PLAN_CATEGORIES, addDays, dayShort, toDateKey } from '../utils/plan-format';
import { Text, TextInput } from '../../../../components/ui/Text';

interface QuickCreatePlanSheetProps {
  visible: boolean;
  initialCategory?: PlanCategory;
  onClose: () => void;
  onCreated: () => void;
}

/** Common meeting points on campus, offered as one-tap places. */
const PLACE_SUGGESTIONS = ['Biblioteca', 'Canchas', 'Comedor', 'Coliseo', 'Cafetería'];
const DAYS_AHEAD = 14;
const MIN_SPOTS = 2;
const MAX_SPOTS = 50;

const pad = (n: number) => n.toString().padStart(2, '0');
const minutesOf = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** Half-hour slots from 06:00 to 23:30. */
const ALL_SLOTS = Array.from({ length: 36 }, (_, i) => {
  const total = 6 * 60 + i * 30;
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
});

/** "In one hour", rounded up to the next quarter, or null when that is past midnight. */
const inOneHour = (now: Date): string | null => {
  const total = Math.ceil((now.getHours() * 60 + now.getMinutes() + 60) / 15) * 15;
  if (total >= 24 * 60) {return null;}
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
};

/**
 * Creates a plan with chips instead of a long form: what, when, where and how
 * many spots. Everything but the title has a sensible default.
 */
export const QuickCreatePlanSheet: React.FC<QuickCreatePlanSheetProps> = ({
  visible,
  initialCategory,
  onClose,
  onCreated,
}) => {
  const insets = useSafeAreaInsets();
  const createPlan = usePlanStore(s => s.createPlan);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PlanCategory>(PlanCategory.DEPORTE);
  const [dateKey, setDateKey] = useState(toDateKey(new Date()));
  const [time, setTime] = useState<string | null>(null);
  const [place, setPlace] = useState('');
  const [details, setDetails] = useState('');
  const [spots, setSpots] = useState(6);
  const [approval, setApproval] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const now = new Date();
  const todayKey = toDateKey(now);
  const isToday = dateKey === todayKey;
  const soon = isToday ? inOneHour(now) : null;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const slots = useMemo(
    () => (isToday ? ALL_SLOTS.filter(s => minutesOf(s) > nowMinutes) : ALL_SLOTS),
    [isToday, nowMinutes],
  );
  const days = useMemo(() => Array.from({ length: DAYS_AHEAD }, (_, i) => toDateKey(addDays(new Date(), i))), []);

  // Fresh form every time the sheet opens; late at night, start on tomorrow.
  useEffect(() => {
    if (!visible) {return;}
    const openedAt = new Date();
    const lateNight = !inOneHour(openedAt);
    setTitle('');
    setCategory(initialCategory ?? PlanCategory.DEPORTE);
    setDateKey(toDateKey(lateNight ? addDays(openedAt, 1) : openedAt));
    setTime(lateNight ? '10:00' : inOneHour(openedAt));
    setPlace('');
    setDetails('');
    setSpots(6);
    setApproval(false);
    setError(null);
  }, [visible, initialCategory]);

  // A time chosen for today can be in the past after switching days back.
  useEffect(() => {
    if (time && isToday && minutesOf(time) <= nowMinutes) {setTime(soon);}
  }, [isToday]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = async () => {
    if (!title.trim()) {
      setError('Escribe de qué se trata el plan');
      return;
    }
    if (!time) {
      setError('Elige una hora');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const created = await createPlan({
        title: title.trim(),
        description: details.trim(),
        category,
        date: dateKey,
        startTime: time,
        locationName: place.trim(),
        maxParticipants: spots,
        requiresApproval: approval,
      });
      if (created) {
        Keyboard.dismiss();
        onCreated();
      } else {
        setError(usePlanStore.getState().error || 'No se pudo publicar el plan. Intenta de nuevo.');
      }
    } finally {
      setSaving(false);
    }
  };

  const Chip = ({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) => (
    <TouchableOpacity style={[styles.chip, selected && styles.chipActive]} onPress={onPress} activeOpacity={0.8}>
      <Text style={[styles.chipText, selected && styles.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop} />
      </TouchableWithoutFeedback>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.avoider} pointerEvents="box-none">
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>Nuevo plan</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} accessibilityLabel="Cerrar">
              <MaterialCommunityIcons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
            <TextInput
              style={styles.titleInput}
              placeholder="Fútbol en las canchas, repaso de cálculo…"
              placeholderTextColor={colors.textMuted}
              value={title}
              onChangeText={t => { setTitle(t); if (error) {setError(null);} }}
              maxLength={80}
              returnKeyType="done"
            />

            <Text style={styles.label}>Tipo</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.chipRow} keyboardShouldPersistTaps="handled">
              {(Object.keys(PLAN_CATEGORIES) as PlanCategory[]).map(c => (
                <Chip
                  key={c}
                  label={`${PLAN_CATEGORIES[c].emoji} ${PLAN_CATEGORIES[c].label}`}
                  selected={category === c}
                  onPress={() => setCategory(c)}
                />
              ))}
            </ScrollView>

            <Text style={styles.label}>Cuándo</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.chipRow} keyboardShouldPersistTaps="handled">
              {days.map(d => (
                <Chip key={d} label={dayShort(d)} selected={dateKey === d} onPress={() => setDateKey(d)} />
              ))}
            </ScrollView>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.bleed, styles.rowGap]} contentContainerStyle={styles.chipRow} keyboardShouldPersistTaps="handled">
              {soon && !slots.includes(soon) && (
                <Chip label={`En 1 h · ${soon}`} selected={time === soon} onPress={() => setTime(soon)} />
              )}
              {slots.map(s => (
                <Chip key={s} label={s} selected={time === s} onPress={() => setTime(s)} />
              ))}
            </ScrollView>

            <Text style={styles.label}>Dónde</Text>
            <TextInput
              style={styles.input}
              placeholder="Lugar del campus"
              placeholderTextColor={colors.textMuted}
              value={place}
              onChangeText={setPlace}
              maxLength={60}
            />
            <View style={[styles.wrapRow, styles.rowGap]}>
              {PLACE_SUGGESTIONS.map(p => (
                <Chip key={p} label={p} selected={place === p} onPress={() => setPlace(place === p ? '' : p)} />
              ))}
            </View>

            <View style={styles.settingRow}>
              <View style={styles.settingText}>
                <Text style={styles.settingTitle}>Cupos</Text>
                <Text style={styles.settingHint}>Contándote a ti</Text>
              </View>
              <View style={styles.stepper}>
                <TouchableOpacity
                  style={styles.stepButton}
                  onPress={() => setSpots(s => Math.max(MIN_SPOTS, s - 1))}
                  accessibilityLabel="Menos cupos">
                  <MaterialCommunityIcons name="minus" size={18} color={colors.primary} />
                </TouchableOpacity>
                <Text style={styles.stepValue}>{spots}</Text>
                <TouchableOpacity
                  style={styles.stepButton}
                  onPress={() => setSpots(s => Math.min(MAX_SPOTS, s + 1))}
                  accessibilityLabel="Más cupos">
                  <MaterialCommunityIcons name="plus" size={18} color={colors.primary} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.settingRow}>
              <View style={styles.settingText}>
                <Text style={styles.settingTitle}>Aprobar a quién entra</Text>
                <Text style={styles.settingHint}>Si está apagado, cualquiera se une al instante</Text>
              </View>
              <Switch
                value={approval}
                onValueChange={setApproval}
                trackColor={{ true: colors.primary, false: '#D1D5DB' }}
              />
            </View>

            <TextInput
              style={[styles.input, styles.details]}
              placeholder="Detalles (opcional): qué llevar, nivel…"
              placeholderTextColor={colors.textMuted}
              value={details}
              onChangeText={setDetails}
              multiline
              maxLength={300}
            />
          </ScrollView>

          {!!error && <Text style={styles.error}>{error}</Text>}
          <TouchableOpacity style={styles.submit} onPress={handleSubmit} disabled={saving} activeOpacity={0.85}>
            {saving ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.submitText}>
                Publicar · {dayShort(dateKey)}{time ? ` ${time}` : ''}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(20, 20, 20, 0.55)' },
  avoider: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '90%',
    backgroundColor: '#F6F8F7',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 10,
  },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: '#D1D5DB' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  title: { fontSize: 22, fontFamily: FONT_FAMILY.BOLD, color: colors.primaryDark },
  content: { paddingHorizontal: 20, paddingBottom: 12 },
  titleInput: {
    fontSize: 18,
    fontFamily: FONT_FAMILY.SEMI_BOLD,
    color: colors.primaryDark,
    backgroundColor: colors.white,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#E2E8E5',
  },
  label: { fontSize: 14, fontFamily: FONT_FAMILY.BOLD, color: '#6B7280', marginTop: 18, marginBottom: 8 },
  // Horizontal rows run edge to edge so chips scroll out of view instead of being cut at the margin.
  bleed: { marginHorizontal: -20 },
  chipRow: { gap: 8, paddingHorizontal: 20 },
  rowGap: { marginTop: 8 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#E2E8E5',
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 14, fontFamily: FONT_FAMILY.SEMI_BOLD, color: colors.primaryDark },
  chipTextActive: { color: colors.white },
  input: {
    fontSize: 15,
    fontFamily: FONT_FAMILY.MEDIUM,
    color: colors.primaryDark,
    backgroundColor: colors.white,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#E2E8E5',
  },
  details: { marginTop: 18, minHeight: 70, textAlignVertical: 'top' },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 18,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.white,
  },
  settingText: { flex: 1 },
  settingTitle: { fontSize: 15, fontFamily: FONT_FAMILY.BOLD, color: colors.primaryDark },
  settingHint: { fontSize: 12, fontFamily: FONT_FAMILY.REGULAR, color: '#6B7280', marginTop: 2 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#E3F4EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: { minWidth: 24, textAlign: 'center', fontSize: 18, fontFamily: FONT_FAMILY.BOLD, color: colors.primaryDark },
  error: {
    marginHorizontal: 20,
    marginTop: 8,
    marginBottom: 8,
    fontSize: 13,
    fontFamily: FONT_FAMILY.MEDIUM,
    color: colors.error,
  },
  submit: {
    marginHorizontal: 20,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: { fontSize: 16, fontFamily: FONT_FAMILY.BOLD, color: colors.white },
});
