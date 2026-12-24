import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useIsFocused } from '@react-navigation/native';
import { View, StyleSheet, ActivityIndicator, ScrollView, TouchableOpacity, useWindowDimensions } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { ErrorModal } from '../../../../components/modals/ErrorModal';
import { colors, valley } from '../../../../config/colors';
import { LoadError } from '../../../../components/LoadError';
import { Plan, PlanCategory } from '../../domain/entities/plan.entity';
import { usePlanStore } from '../store/plan.store';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { PlanRow } from './PlanRow';
import { QuickCreatePlanSheet } from './QuickCreatePlanSheet';
import {
  PLAN_CATEGORIES,
  categoryMeta,
  dayHeading,
  dayShort,
  formatPlanTime,
  groupPlansByDay,
  isUpcomingPlan,
} from '../utils/plan-format';
import { Text } from '../../../../components/ui/Text';

interface PlansTabProps {
  onPlanPress: (planId: string) => void;
  onMyPlansPress?: () => void;
}

/** Categories offered as one-tap starters in the composer. */
const QUICK_CATEGORIES: PlanCategory[] = [PlanCategory.DEPORTE, PlanCategory.CAFE, PlanCategory.ESTUDIO, PlanCategory.FIESTA];

/** Deporte is the same green as the composer behind it, so there it goes lighter. */
const QUICK_COLORS: Partial<Record<PlanCategory, string>> = { [PlanCategory.DEPORTE]: '#1B7A55' };

/**
 * Plans feed: create in one tap, see your next plans, then everything coming up
 * grouped by day with the join action on each row.
 */
export const PlansTab: React.FC<PlansTabProps> = ({ onPlanPress, onMyPlansPress }) => {
  const plans = usePlanStore(s => s.plans);
  const myPlans = usePlanStore(s => s.myPlans);
  const isLoading = usePlanStore(s => s.isLoading);
  const loadError = usePlanStore(s => s.error);
  const { fetchPlans, fetchMyPlans, subscribeToPlans, joinPlan } = usePlanStore.getState();

  const { fontScale } = useWindowDimensions();
  const [category, setCategory] = useState<PlanCategory | 'ALL'>('ALL');
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createCategory, setCreateCategory] = useState<PlanCategory | undefined>();
  const [loadedOnce, setLoadedOnce] = useState(false);

  useEffect(() => {
    Promise.all([fetchPlans(), fetchMyPlans()]).finally(() => setLoadedOnce(true));
  }, [fetchPlans, fetchMyPlans]);

  // Listen for changes only while the feed is on screen (not behind a chat or
  // another tab); on coming back, reload once to catch what changed meanwhile.
  const isFocused = useIsFocused();
  const wasFocused = useRef(isFocused);
  useEffect(() => {
    if (!isFocused) {
      wasFocused.current = false;
      return;
    }
    if (!wasFocused.current) {
      wasFocused.current = true;
      fetchPlans();
      fetchMyPlans();
    }
    return subscribeToPlans();
  }, [isFocused, fetchPlans, fetchMyPlans, subscribeToPlans]);

  const upcoming = useMemo(() => plans.filter(p => isUpcomingPlan(p)), [plans]);

  const mine = useMemo(
    () => myPlans
      .filter(p => isUpcomingPlan(p) && (p.isCreator || p.isParticipating))
      .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime))
      .slice(0, 10),
    [myPlans],
  );

  // Only offer the categories that have plans, so a chip never leads to an empty list.
  const availableCategories = useMemo(() => {
    const counts = new Map<PlanCategory, number>();
    upcoming.forEach(p => counts.set(p.category, (counts.get(p.category) ?? 0) + 1));
    return (Object.keys(PLAN_CATEGORIES) as PlanCategory[])
      .filter(c => counts.has(c))
      .map(c => ({ key: c, count: counts.get(c) ?? 0 }));
  }, [upcoming]);

  const activeCategory = category !== 'ALL' && availableCategories.some(c => c.key === category) ? category : 'ALL';
  const visible = activeCategory === 'ALL' ? upcoming : upcoming.filter(p => p.category === activeCategory);
  const groups = groupPlansByDay(visible);

  const openCreate = (preset?: PlanCategory) => {
    setCreateCategory(preset);
    setCreateOpen(true);
  };

  const handleJoin = async (plan: Plan) => {
    setJoiningId(plan.id);
    try {
      const ok = await joinPlan(plan.id);
      if (!ok) {
        setErrorMessage(usePlanStore.getState().error || 'No pudimos unirte al plan. Intenta de nuevo.');
      }
    } finally {
      setJoiningId(null);
    }
  };

  // Wider with bigger text, so long words are not cut in two.
  const mineWidth = 184 * Math.min(1.35, Math.max(1, fontScale));

  const renderMine = (plan: Plan) => {
    const meta = categoryMeta(plan.category);
    return (
      <TouchableOpacity
        key={plan.id}
        style={[styles.mineCard, { width: mineWidth, backgroundColor: meta.color }]}
        onPress={() => onPlanPress(plan.id)}
        accessibilityRole="button"
        activeOpacity={0.85}>
        <Text style={[styles.mineWhen, { color: meta.ink }]}>{dayShort(plan.date)}, {formatPlanTime(plan.startTime)}</Text>
        <Text style={[styles.mineTitle, { color: meta.ink }]} numberOfLines={3}>{plan.title}</Text>
        <Text style={[styles.mineRole, { color: meta.ink }]}>{plan.isCreator ? 'Organizas tú' : 'Vas a ir'}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <ErrorModal visible={!!errorMessage} message={errorMessage || ''} onClose={() => setErrorMessage(null)} />

      {/* Composer: the fastest way to start a plan */}
      <View style={styles.composer}>
        <TouchableOpacity style={styles.composerInput} onPress={() => openCreate()} accessibilityRole="button" activeOpacity={0.8}>
          <Text style={styles.composerTitle}>¿Qué plan armas hoy?</Text>
          <View style={styles.composerPlus}>
            <MaterialCommunityIcons name="plus" size={26} color={valley.tinta} />
          </View>
        </TouchableOpacity>
        <View style={styles.quickRow}>
          {QUICK_CATEGORIES.map(c => (
            <TouchableOpacity
              key={c}
              style={[styles.quickChip, { backgroundColor: QUICK_COLORS[c] ?? PLAN_CATEGORIES[c].color }]}
              onPress={() => openCreate(c)}
              accessibilityRole="button"
              accessibilityLabel={`Crear plan de ${PLAN_CATEGORIES[c].label}`}
              activeOpacity={0.8}>
              <MaterialCommunityIcons name={PLAN_CATEGORIES[c].icon} size={30} color={PLAN_CATEGORIES[c].ink} />
              <Text style={[styles.quickLabel, { color: PLAN_CATEGORIES[c].ink }]} numberOfLines={1} maxFontSizeMultiplier={1}>
                {PLAN_CATEGORIES[c].label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Your next plans */}
      {mine.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Tus próximos</Text>
            {onMyPlansPress && (
              <TouchableOpacity onPress={onMyPlansPress} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={styles.link}>Ver todos</Text>
              </TouchableOpacity>
            )}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mineList}>
            {mine.map(renderMine)}
          </ScrollView>
        </View>
      )}

      {/* Category filter, only when there is something to filter */}
      {availableCategories.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {[{ key: 'ALL' as const, count: upcoming.length }, ...availableCategories].map(c => {
            const selected = activeCategory === c.key;
            const label = c.key === 'ALL' ? 'Todos' : PLAN_CATEGORIES[c.key].label;
            return (
              <TouchableOpacity
                key={c.key}
                style={[styles.chip, selected && styles.chipActive]}
                onPress={() => setCategory(c.key)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                activeOpacity={0.8}>
                <Text style={[styles.chipText, selected && styles.chipTextActive]}>{label}</Text>
                <Text style={[styles.chipCount, selected && styles.chipTextActive]}>{c.count}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {/* Feed grouped by day */}
      {!loadedOnce && isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={valley.selva} />
        </View>
      ) : loadError && plans.length === 0 ? (
        <LoadError what="los planes" onRetry={() => { fetchPlans(); fetchMyPlans(); }} retrying={isLoading} />
      ) : groups.length === 0 ? (
        <EmptyState
          icon="hand-wave-outline"
          title="Arma el primer plan"
          text="No hay planes próximos todavía. Propón uno y otros estudiantes se pueden unir."
          action={{ label: 'Crear plan', icon: 'plus', onPress: () => openCreate() }}
        />
      ) : (
        groups.map(group => (
          <View key={group.dateKey} style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{dayHeading(group.dateKey)}</Text>
              <Text style={styles.sectionCount}>
                {group.plans.length} {group.plans.length === 1 ? 'plan' : 'planes'}
              </Text>
            </View>
            <View style={styles.rows}>
              {group.plans.map(plan => (
                <PlanRow
                  key={plan.id}
                  plan={plan}
                  joining={joiningId === plan.id}
                  onPress={() => onPlanPress(plan.id)}
                  onJoin={() => handleJoin(plan)}
                />
              ))}
            </View>
          </View>
        ))
      )}

      <QuickCreatePlanSheet
        visible={createOpen}
        initialCategory={createCategory}
        onClose={() => setCreateOpen(false)}
        onCreated={() => {
          setCreateOpen(false);
          fetchPlans();
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 4 },

  composer: {
    marginHorizontal: 20,
    marginBottom: 28,
    padding: 18,
    borderRadius: 6,
    borderTopRightRadius: 48,
    backgroundColor: valley.selva,
    gap: 16,
  },
  composerInput: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  composerTitle: { flex: 1, fontSize: 28, lineHeight: 28, fontWeight: '800', color: colors.white, letterSpacing: -0.4 },
  composerPlus: {
    width: 52,
    height: 52,
    borderRadius: 6,
    borderTopRightRadius: 26,
    backgroundColor: valley.maiz,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickRow: { flexDirection: 'row', gap: 8 },
  quickChip: { flex: 1, minHeight: 74, justifyContent: 'space-between', padding: 9, paddingRight: 2, borderRadius: 4 },
  quickLabel: { fontSize: 14, fontWeight: '700' },

  section: { marginBottom: 20 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 26, fontWeight: '800', color: valley.tinta, letterSpacing: -0.3 },
  sectionCount: { fontSize: 14, fontWeight: '500', color: '#4C5A53' },
  link: { fontSize: 15, fontWeight: '700', color: valley.selva },

  mineList: { paddingHorizontal: 20, gap: 10 },
  mineCard: { minHeight: 142, padding: 14, borderRadius: 6, borderTopRightRadius: 40 },
  mineWhen: { fontSize: 14, fontWeight: '700', marginRight: 16 },
  mineTitle: { flex: 1, fontSize: 20, lineHeight: 21, fontWeight: '800', marginTop: 8, marginBottom: 10 },
  mineRole: { fontSize: 13, fontWeight: '600' },

  chips: { paddingHorizontal: 20, gap: 8, marginBottom: 22 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    minHeight: 40,
    borderRadius: 6,
    backgroundColor: colors.white,
  },
  chipActive: { backgroundColor: valley.selva, borderTopRightRadius: 20 },
  chipText: { fontSize: 14, fontWeight: '600', color: valley.tinta },
  chipCount: { fontSize: 13, fontWeight: '600', color: '#4C5A53' },
  chipTextActive: { color: colors.white },

  rows: { paddingHorizontal: 20 },
  loading: { paddingVertical: 60, alignItems: 'center' },
});
