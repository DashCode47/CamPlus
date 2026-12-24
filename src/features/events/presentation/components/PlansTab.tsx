import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useIsFocused } from '@react-navigation/native';
import { View, StyleSheet, ActivityIndicator, ScrollView, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { ErrorModal } from '../../../../components/modals/ErrorModal';
import { colors } from '../../../../config/colors';
import { LoadError } from '../../../../components/LoadError';
import { FONT_FAMILY } from '../../../../config/globalStyles';
import { Plan, PlanCategory } from '../../domain/entities/plan.entity';
import { usePlanStore } from '../store/plan.store';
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

  const renderMine = (plan: Plan) => {
    const meta = categoryMeta(plan.category);
    return (
      <TouchableOpacity key={plan.id} style={styles.mineCard} onPress={() => onPlanPress(plan.id)} activeOpacity={0.85}>
        <View style={styles.mineTop}>
          <Text style={styles.mineEmoji}>{meta.emoji}</Text>
          <Text style={styles.mineWhen}>{dayShort(plan.date)} · {formatPlanTime(plan.startTime)}</Text>
        </View>
        <Text style={styles.mineTitle} numberOfLines={2}>{plan.title}</Text>
        <Text style={styles.mineRole}>{plan.isCreator ? 'Organizas tú' : 'Vas a ir'}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <ErrorModal visible={!!errorMessage} message={errorMessage || ''} onClose={() => setErrorMessage(null)} />

      {/* Composer: the fastest way to start a plan */}
      <View style={styles.composer}>
        <TouchableOpacity style={styles.composerInput} onPress={() => openCreate()} activeOpacity={0.8}>
          <MaterialCommunityIcons name="lightning-bolt" size={20} color={colors.accent} />
          <Text style={styles.composerPlaceholder}>¿Qué plan armas hoy?</Text>
          <View style={styles.composerPlus}>
            <MaterialCommunityIcons name="plus" size={18} color={colors.white} />
          </View>
        </TouchableOpacity>
        <View style={styles.quickRow}>
          {QUICK_CATEGORIES.map(c => (
            <TouchableOpacity
              key={c}
              style={[styles.quickChip, { backgroundColor: PLAN_CATEGORIES[c].tint }]}
              onPress={() => openCreate(c)}
              accessibilityLabel={`Crear plan de ${PLAN_CATEGORIES[c].label}`}
              activeOpacity={0.8}>
              <Text style={styles.quickEmoji}>{PLAN_CATEGORIES[c].emoji}</Text>
              <Text style={styles.quickLabel}>{PLAN_CATEGORIES[c].label}</Text>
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
            const label = c.key === 'ALL' ? 'Todos' : `${PLAN_CATEGORIES[c.key].emoji} ${PLAN_CATEGORIES[c.key].label}`;
            return (
              <TouchableOpacity
                key={c.key}
                style={[styles.chip, selected && styles.chipActive]}
                onPress={() => setCategory(c.key)}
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
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : loadError && plans.length === 0 ? (
        <LoadError what="los planes" onRetry={() => { fetchPlans(); fetchMyPlans(); }} retrying={isLoading} />
      ) : groups.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyEmoji}>🙌</Text>
          <Text style={styles.emptyTitle}>Arma el primer plan</Text>
          <Text style={styles.emptyText}>
            No hay planes próximos todavía. Propón uno y otros estudiantes se pueden unir.
          </Text>
          <TouchableOpacity style={styles.emptyButton} onPress={() => openCreate()} activeOpacity={0.85}>
            <MaterialCommunityIcons name="plus" size={18} color={colors.white} />
            <Text style={styles.emptyButtonText}>Crear plan</Text>
          </TouchableOpacity>
        </View>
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
    marginBottom: 20,
    padding: 12,
    borderRadius: 22,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#E8EEEB',
    gap: 10,
  },
  composerInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 6,
  },
  composerPlaceholder: {
    flex: 1,
    fontSize: 16,
    fontFamily: FONT_FAMILY.MEDIUM,
    color: '#6B7280',
  },
  composerPlus: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickRow: { flexDirection: 'row', gap: 8 },
  quickChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 14,
    gap: 2,
  },
  quickEmoji: { fontSize: 20 },
  quickLabel: { fontSize: 12, fontFamily: FONT_FAMILY.SEMI_BOLD, color: colors.primaryDark },

  section: { marginBottom: 12 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 20, fontFamily: FONT_FAMILY.BOLD, color: colors.primaryDark, letterSpacing: -0.3 },
  sectionCount: { fontSize: 13, fontFamily: FONT_FAMILY.MEDIUM, color: colors.textMuted },
  link: { fontSize: 14, fontFamily: FONT_FAMILY.BOLD, color: colors.primary },

  mineList: { paddingHorizontal: 20, gap: 10 },
  mineCard: {
    width: 150,
    padding: 12,
    borderRadius: 18,
    backgroundColor: colors.primary,
    gap: 6,
  },
  mineTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  mineEmoji: { fontSize: 16 },
  mineWhen: { fontSize: 12, fontFamily: FONT_FAMILY.BOLD, color: colors.accent },
  mineTitle: { fontSize: 15, fontFamily: FONT_FAMILY.BOLD, color: colors.white, minHeight: 36 },
  mineRole: { fontSize: 12, fontFamily: FONT_FAMILY.MEDIUM, color: 'rgba(255,255,255,0.7)' },

  chips: { paddingHorizontal: 20, gap: 8, marginBottom: 16 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#E2E8E5',
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 14, fontFamily: FONT_FAMILY.SEMI_BOLD, color: colors.primaryDark },
  chipCount: { fontSize: 12, fontFamily: FONT_FAMILY.BOLD, color: colors.textMuted },
  chipTextActive: { color: colors.white },

  rows: { paddingHorizontal: 20 },

  loading: { paddingVertical: 60, alignItems: 'center' },
  empty: { alignItems: 'center', paddingHorizontal: 40, paddingVertical: 32 },
  emptyEmoji: { fontSize: 44 },
  emptyTitle: { fontSize: 20, fontFamily: FONT_FAMILY.BOLD, color: colors.primaryDark, marginTop: 12 },
  emptyText: {
    fontSize: 14,
    fontFamily: FONT_FAMILY.REGULAR,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 18,
    paddingHorizontal: 20,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
  },
  emptyButtonText: { fontSize: 15, fontFamily: FONT_FAMILY.BOLD, color: colors.white },
});
