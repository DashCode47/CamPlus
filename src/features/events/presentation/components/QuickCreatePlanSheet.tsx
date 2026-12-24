import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  ScrollView,
  Keyboard,
} from 'react-native';
import { KeyboardAvoidingView } from '../../../../components/ui/KeyboardAvoidingView';
import { Modal } from '../../../../components/ui/Modal';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { valley } from '../../../../config/colors';
import { PlanCategory } from '../../domain/entities/plan.entity';
import { usePlanStore } from '../store/plan.store';
import { PLAN_CATEGORIES, addDays, dayShort, toDateKey } from '../utils/plan-format';
import { Button } from '../../../../components/ui/Button';
import { Chip } from '../../../../components/ui/Chip';
import { FormField } from '../../../../components/ui/FormField';
import { Text } from '../../../../components/ui/Text';
import { TextField } from '../../../../components/ui/TextField';
import { ApprovalField, CategoryField, ChipLine, DetailsField, PLAN_LIMITS, PlaceField, SpotsField } from './PlanFields';
import { PlanHero } from './PlanHero';

interface QuickCreatePlanSheetProps {
  visible: boolean;
  initialCategory?: PlanCategory;
  onClose: () => void;
  onCreated: () => void;
}

const DAYS_AHEAD = 14;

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

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar">
        <View style={styles.backdrop} />
      </TouchableWithoutFeedback>

      <KeyboardAvoidingView style={styles.avoider} pointerEvents="box-none">
        <View style={styles.sheet}>
          {/* The plan as others will see it, filling in as it is written. */}
          <PlanHero
            size="small"
            category={category}
            when={`${dayShort(dateKey)}${time ? `, ${time.replace(/^0/, '')}` : ''}`}
            title={title.trim() || 'Tu nuevo plan'}
            placeholder={!title.trim()}
            place={place.trim()}
          />
          <TouchableOpacity style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar">
            <MaterialCommunityIcons name="close" size={24} color={PLAN_CATEGORIES[category].ink} />
          </TouchableOpacity>

          <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
            <FormField label="Qué">
              <TextField
                placeholder="Fútbol en las canchas, repaso de cálculo…"
                accessibilityLabel="Qué"
                value={title}
                onChangeText={t => { setTitle(t); setError(null); }}
                maxLength={PLAN_LIMITS.title}
                returnKeyType="done"
              />
            </FormField>
            <CategoryField value={category} onChange={setCategory} />

            <FormField label="Cuándo">
              <ChipLine>
                {days.map(d => <Chip key={d} label={dayShort(d)} selected={dateKey === d} onPress={() => setDateKey(d)} />)}
              </ChipLine>
              <View style={styles.gap} />
              <ChipLine>
                {soon && !slots.includes(soon) ? <Chip label={`En 1 h, ${soon}`} selected={time === soon} onPress={() => setTime(soon)} /> : null}
                {slots.map(s => <Chip key={s} label={s} selected={time === s} onPress={() => setTime(s)} />)}
              </ChipLine>
            </FormField>

            <PlaceField value={place} onChange={setPlace} />
            <SpotsField value={spots} onChange={setSpots} />
            <ApprovalField value={approval} onChange={setApproval} />
            <View style={styles.gap} />
            <DetailsField value={details} onChange={setDetails} />
          </ScrollView>

          <View style={[styles.footer, { paddingBottom: insets.bottom + 10 }]}>
            {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
            <Button label="Publicar plan" onPress={handleSubmit} loading={saving} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(4,19,12,0.5)' },
  avoider: { flex: 1, justifyContent: 'flex-end' },
  sheet: { height: '90%', borderTopLeftRadius: 6, borderTopRightRadius: 48, overflow: 'hidden', backgroundColor: valley.papel },
  close: { position: 'absolute', top: 8, right: 16, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1 },
  content: { padding: 20, paddingBottom: 8 },
  gap: { height: 10 },
  footer: { paddingHorizontal: 20, paddingTop: 12 },
  error: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: '#B42318', marginBottom: 10 },
});
