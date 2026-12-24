import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LoadError } from '../../../../components/LoadError';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { Button } from '../../../../components/ui/Button';
import { FormField } from '../../../../components/ui/FormField';
import { Text } from '../../../../components/ui/Text';
import { TextField } from '../../../../components/ui/TextField';
import { valley } from '../../../../config/colors';
import { useHideNavbar } from '../../../../hooks/useHideNavbar';
import { EventStackParamList } from '../../../../navigation/types';
import { DepartureFields } from '../../../trips/presentation/components/TripFields';
import { PlanCategory } from '../../domain/entities/plan.entity';
import { ApprovalField, CategoryField, DetailsField, PLAN_LIMITS, PlaceField, SpotsField } from '../components/PlanFields';
import { PlanHero } from '../components/PlanHero';
import { usePlanStore } from '../store/plan.store';
import { dayShort, parsePlanDate, toDateKey } from '../utils/plan-format';

interface Draft {
  title: string;
  category: PlanCategory;
  details: string;
  when: Date;
  place: string;
  spots: number | null;
  approval: boolean;
}

const clock = (date: Date) => `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

export const EditPlanScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<EventStackParamList, 'EditPlan'>>();
  const { planId } = useRoute<RouteProp<EventStackParamList, 'EditPlan'>>().params;
  const { fetchPlanById, updatePlan } = usePlanStore();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [going, setGoing] = useState(1);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useHideNavbar(true);

  const load = useCallback(async () => {
    setFailed(false);
    const plan = await fetchPlanById(planId);
    if (!plan) {
      setFailed(true);
      return;
    }
    const when = parsePlanDate(plan.date);
    const [hours, minutes] = plan.startTime.split(':').map(Number);
    when.setHours(hours, minutes);
    setGoing(plan.participantsCount || 1);
    setDraft({
      title: plan.title,
      category: plan.category,
      details: plan.description || '',
      when,
      place: plan.locationName || '',
      spots: plan.maxParticipants,
      approval: plan.requiresApproval,
    });
  }, [planId, fetchPlanById]);

  useEffect(() => {
    load();
  }, [load]);

  const set = (change: Partial<Draft>) => {
    setError(null);
    setDraft(prev => prev && { ...prev, ...change });
  };

  const save = async () => {
    if (!draft) {return;}
    if (!draft.title.trim()) {
      setError('Escribe de qué se trata el plan.');
      return;
    }
    setSaving(true);
    const saved = await updatePlan(planId, {
      title: draft.title.trim(),
      description: draft.details.trim(),
      category: draft.category,
      date: toDateKey(draft.when),
      startTime: clock(draft.when),
      locationName: draft.place.trim(),
      maxParticipants: draft.spots ?? undefined,
      requiresApproval: draft.approval,
    });
    setSaving(false);
    if (saved) {navigation.goBack();} else {setError('No pudimos guardar los cambios. Revisa tu conexión e intenta de nuevo.');}
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title="Editar plan" onBack={() => navigation.goBack()} />
      {!draft ? (
        failed ? <LoadError what="el plan" onRetry={load} /> : <ActivityIndicator style={styles.loading} size="large" color={valley.selva} />
      ) : (
        <>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <PlanHero
              category={draft.category}
              when={`${dayShort(toDateKey(draft.when))}, ${clock(draft.when).replace(/^0/, '')}`}
              title={draft.title.trim() || 'Tu plan'}
              placeholder={!draft.title.trim()}
              place={draft.place.trim()}
            />
            <View style={styles.form}>
              <FormField label="Qué">
                <TextField value={draft.title} onChangeText={title => set({ title })} placeholder="De qué se trata" accessibilityLabel="Qué" maxLength={PLAN_LIMITS.title} />
              </FormField>
              <CategoryField value={draft.category} onChange={category => set({ category })} />
              <View style={styles.when}>
                <DepartureFields value={draft.when} onChange={when => set({ when })} verb="es" />
              </View>
              <PlaceField value={draft.place} onChange={place => set({ place })} />
              <SpotsField value={draft.spots} min={Math.max(PLAN_LIMITS.minSpots, going)} onChange={spots => set({ spots })} />
              <ApprovalField value={draft.approval} onChange={approval => set({ approval })} />
              <View style={styles.gap} />
              <DetailsField value={draft.details} onChange={details => set({ details })} />
            </View>
          </ScrollView>
          <View style={[styles.footer, { paddingBottom: insets.bottom + 10 }]}>
            {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
            <Button label="Guardar cambios" onPress={save} loading={saving} />
          </View>
        </>
      )}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: valley.papel },
  loading: { paddingVertical: 80 },
  form: { padding: 20, paddingBottom: 8 },
  when: { marginBottom: 18 },
  gap: { height: 10 },
  footer: { paddingHorizontal: 20, paddingTop: 12 },
  error: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: '#B42318', marginBottom: 10 },
});
