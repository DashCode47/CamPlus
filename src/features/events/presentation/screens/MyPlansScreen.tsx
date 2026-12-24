import React, { useCallback, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LoadError } from '../../../../components/LoadError';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { SegmentedControl } from '../../../../components/SegmentedControl';
import { ConfirmationModal } from '../../../../components/modals/ConfirmationModal';
import { ErrorModal } from '../../../../components/modals/ErrorModal';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { globalStyles } from '../../../../config/globalStyles';
import { EventStackParamList } from '../../../../navigation/types';
import { Plan } from '../../domain/entities/plan.entity';
import { MyPlanCard } from '../components/MyPlanCard';
import { PlanDetailSheet } from '../components/PlanDetailSheet';
import { QuickCreatePlanSheet } from '../components/QuickCreatePlanSheet';
import { usePlanStore } from '../store/plan.store';
import { closedLabel } from '../utils/plan-format';

type Tab = 'created' | 'joined';
type Change = 'cancel' | 'delete' | 'leave';

const byDate = (a: Plan, b: Plan) => (a.date + a.startTime).localeCompare(b.date + b.startTime);

const question = (kind: Change, plan: Plan) => ({
  cancel: {
    title: '¿Cancelar el plan?',
    message: `"${plan.title}" dejará de aparecer en Comunidad y avisaremos a quienes iban. No se puede deshacer.`,
    confirm: 'Cancelar plan',
    failed: 'No pudimos cancelar el plan. Intenta de nuevo.',
  },
  delete: {
    title: '¿Eliminar el plan?',
    message: `"${plan.title}" se borra con sus comentarios. No se puede deshacer.`,
    confirm: 'Eliminar',
    failed: 'No pudimos eliminar el plan. Intenta de nuevo.',
  },
  leave: {
    title: plan.isRequested ? '¿Retirar tu solicitud?' : '¿Salir del plan?',
    message: plan.isRequested ? `Ya no pedirás entrar a "${plan.title}".` : `Tu cupo en "${plan.title}" queda libre para alguien más.`,
    confirm: plan.isRequested ? 'Retirar' : 'Salir',
    failed: 'No pudimos sacarte del plan. Intenta de nuevo.',
  },
}[kind]);

export const MyPlansScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<EventStackParamList>>();
  const insets = useSafeAreaInsets();
  const { myPlans, error: loadError, fetchMyPlans, cancelPlan, deletePlan, joinPlan, leavePlan } = usePlanStore();
  const [tab, setTab] = useState<Tab>('created');
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [openPlanId, setOpenPlanId] = useState<string | null>(null);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [asking, setAsking] = useState<{ kind: Change; plan: Plan } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  // Also on return: editing or accepting someone changes the cards.
  useFocusEffect(useCallback(() => {
    fetchMyPlans().finally(() => setLoadedOnce(true));
  }, [fetchMyPlans]));

  const refresh = async () => {
    setRefreshing(true);
    await fetchMyPlans();
    setRefreshing(false);
  };

  const apply = async () => {
    if (!asking) {return;}
    const { kind, plan } = asking;
    setAsking(null);
    setBusyId(plan.id);
    const done = await { cancel: cancelPlan, delete: deletePlan, leave: leavePlan }[kind](plan.id);
    setBusyId(null);
    if (!done) {setProblem(question(kind, plan).failed);}
  };

  const shown = myPlans.filter(plan => (tab === 'created') === plan.isCreator);
  const open = shown.filter(plan => !closedLabel(plan)).sort(byDate);
  const sections = [
    { title: 'Lo que viene', plans: open.filter(plan => !plan.isRequested) },
    { title: 'Esperan respuesta', plans: open.filter(plan => plan.isRequested) },
    { title: 'Historial', plans: shown.filter(plan => closedLabel(plan)).sort((a, b) => byDate(b, a)) },
  ].filter(section => section.plans.length > 0);
  const text = asking ? question(asking.kind, asking.plan) : null;

  return (
    <View style={styles.container}>
      <ScreenHeader title="Mis planes" onBack={() => navigation.goBack()} />
      <SegmentedControl
        style={styles.segments}
        value={tab}
        onChange={setTab}
        segments={[{ key: 'created', label: 'Creados' }, { key: 'joined', label: 'Unidos' }]}
      />

      <ScrollView
        contentContainerStyle={{ paddingBottom: globalStyles.getBottomSafeArea(insets) + 16 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={valley.selva} colors={[valley.selva]} />}>
        {!loadedOnce && myPlans.length === 0 ? (
          <ActivityIndicator style={styles.loading} size="large" color={valley.selva} />
        ) : loadError && myPlans.length === 0 ? (
          <LoadError what="tus planes" onRetry={refresh} retrying={refreshing} />
        ) : sections.length === 0 ? (
          tab === 'created' ? (
            <EmptyState
              icon="hand-wave-outline"
              title="Aún no has creado planes"
              text="Propón uno y otros estudiantes se pueden unir."
              action={{ label: 'Crear plan', icon: 'plus', onPress: () => setCreateOpen(true) }}
            />
          ) : (
            <EmptyState
              icon="account-group-outline"
              title="Aún no te has unido a ningún plan"
              text="Mira los que hay esta semana en Comunidad."
              action={{ label: 'Ver planes', onPress: () => navigation.popTo('EventsList', { tab: 'planes' }) }}
            />
          )
        ) : (
          sections.map(section => (
            <View key={section.title} style={styles.section}>
              <Text style={styles.sectionTitle} accessibilityRole="header">{section.title}</Text>
              {section.plans.map(plan => (
                <MyPlanCard
                  key={plan.id}
                  plan={plan}
                  busy={busyId === plan.id}
                  onOpen={() => { setOpenPlanId(plan.id); setSheetVisible(true); }}
                  onParticipants={() => navigation.navigate('ManagePlanParticipants', { planId: plan.id })}
                  onEdit={() => navigation.navigate('EditPlan', { planId: plan.id })}
                  onCancel={() => setAsking({ kind: 'cancel', plan })}
                  onDelete={() => setAsking({ kind: 'delete', plan })}
                  onLeave={() => setAsking({ kind: 'leave', plan })}
                />
              ))}
            </View>
          ))
        )}
      </ScrollView>

      <QuickCreatePlanSheet
        visible={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => { setCreateOpen(false); refresh(); }}
      />
      <PlanDetailSheet
        planId={openPlanId}
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        onJoin={leave => (leave ? leavePlan(openPlanId!) : joinPlan(openPlanId!))}
        onViewComments={(planId, planTitle) => navigation.navigate('PlanComments', { planId, planTitle })}
        onManage={planId => { setSheetVisible(false); navigation.navigate('ManagePlanParticipants', { planId }); }}
      />
      <ConfirmationModal
        visible={!!asking}
        title={text?.title ?? ''}
        message={text?.message ?? ''}
        type="danger"
        confirmText={text?.confirm}
        cancelText="Volver"
        onConfirm={apply}
        onCancel={() => setAsking(null)}
      />
      <ErrorModal visible={!!problem} message={problem ?? ''} onClose={() => setProblem(null)} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: valley.papel },
  segments: { marginHorizontal: 20, marginTop: 4, marginBottom: 8 },
  loading: { paddingVertical: 60 },
  section: { paddingHorizontal: 20, paddingVertical: 12, gap: 12 },
  sectionTitle: { fontSize: 26, fontWeight: '800', color: valley.tinta, letterSpacing: -0.3 },
});
