import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { LoadError } from '../../../../components/LoadError';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { ConfirmationModal } from '../../../../components/modals/ConfirmationModal';
import { ErrorModal } from '../../../../components/modals/ErrorModal';
import { Button } from '../../../../components/ui/Button';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { globalStyles } from '../../../../config/globalStyles';
import { EventStackParamList } from '../../../../navigation/types';
import { shareLink } from '../../../../services/deep-links';
import { Avatar } from '../../../trips/presentation/components/Avatar';
import { BlockLink } from '../../../blocks/presentation/components/BlockLink';
import { Plan, PlanParticipant, PlanParticipantRole, PlanParticipantStatus } from '../../domain/entities/plan.entity';
import { PlanHero } from '../components/PlanHero';
import { PlanSeats } from '../components/PlanSeats';
import { usePlanStore } from '../store/plan.store';
import { closedLabel, dayHeading, dayShort, formatPlanTime, spotsLabel } from '../utils/plan-format';

const nameOf = (participant: PlanParticipant) => participant.user?.name || 'Usuario';

export const ManagePlanParticipantsScreen: React.FC = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { planId } = useRoute<RouteProp<EventStackParamList, 'ManagePlanParticipants'>>().params;
  const { fetchPlanById, approveParticipant, removeParticipant } = usePlanStore();
  const [plan, setPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [asking, setAsking] = useState<PlanParticipant | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const load = useCallback(async () => {
    const data = await fetchPlanById(planId);
    if (data) {setPlan(data);}
    setLoading(false);
  }, [planId, fetchPlanById]);

  useEffect(() => {
    load();
  }, [load]);

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const run = async (participant: PlanParticipant, action: typeof approveParticipant, failed: string) => {
    setBusyId(participant.id);
    const done = await action(planId, participant.userId);
    if (done) {await load();}
    setBusyId(null);
    if (!done) {setProblem(failed);}
  };

  const isRequest = asking?.status === PlanParticipantStatus.PENDING;
  const confirm = () => {
    if (!asking) {return;}
    setAsking(null);
    run(asking, removeParticipant, isRequest ? 'No pudimos rechazar la solicitud. Intenta de nuevo.' : 'No pudimos quitar a esta persona. Intenta de nuevo.');
  };

  const present = plan?.participants?.filter(p => p.leftAt === null) ?? [];
  const requests = present.filter(p => p.status === PlanParticipantStatus.PENDING);
  const going = present.filter(p => p.status === PlanParticipantStatus.APPROVED);

  return (
    <View style={styles.container}>
      <ScreenHeader title="Participantes" onBack={() => navigation.goBack()} />
      {!plan ? (
        loading
          ? <ActivityIndicator style={styles.loading} size="large" color={valley.selva} />
          : <LoadError what="los participantes" onRetry={() => { setLoading(true); load(); }} />
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingBottom: globalStyles.getBottomSafeArea(insets) + 16 }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={valley.selva} colors={[valley.selva]} />}>
          <PlanHero size="small" category={plan.category} when={`${dayHeading(plan.date)}, ${formatPlanTime(plan.startTime)}`} title={plan.title} place={plan.locationName} style={styles.hero} />
          <View style={styles.seats}>
            <PlanSeats plan={plan} size={30} people={10} />
            <Text style={styles.spots}>{spotsLabel(plan)}</Text>
          </View>

          {requests.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.title} accessibilityRole="header">Quieren unirse</Text>
              {requests.map(participant => (
                <View key={participant.id} style={styles.request}>
                  <View style={styles.person}>
                    <Avatar name={nameOf(participant)} url={participant.user?.avatarUrl} size={48} />
                    <Text style={styles.requestName}>{nameOf(participant)}</Text>
                    <BlockLink
                      compact
                      person={{ id: participant.userId, name: nameOf(participant) }}
                      onBlocked={() => run(participant, removeParticipant, 'La bloqueaste, pero no pudimos rechazar su solicitud. Recházala desde aquí.')}
                    />
                  </View>
                  <View style={styles.actions}>
                    <Button label="Rechazar" variant="secondary" style={styles.action} disabled={busyId !== null} onPress={() => setAsking(participant)} />
                    <Button
                      label="Aceptar"
                      style={styles.action}
                      loading={busyId === participant.id}
                      disabled={busyId !== null}
                      onPress={() => run(participant, approveParticipant, 'No pudimos aceptar la solicitud. Intenta de nuevo.')}
                    />
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          <View style={styles.section}>
            <Text style={styles.title} accessibilityRole="header">
              {going.length === 0 ? 'Aún no va nadie' : going.length === 1 ? 'Va 1 persona' : `Van ${going.length} personas`}
            </Text>
            <View style={styles.list}>
              {going.map((participant, i) => {
                const organizer = participant.role === PlanParticipantRole.CREATOR;
                return (
                  <View key={participant.id} style={[styles.person, styles.row, i > 0 && styles.divider]}>
                    <Avatar name={nameOf(participant)} url={participant.user?.avatarUrl} size={42} />
                    <View style={styles.flex}>
                      <Text style={styles.name}>{nameOf(participant)}</Text>
                      {organizer ? <Text style={styles.role}>Organiza</Text> : null}
                    </View>
                    {organizer ? null : busyId === participant.id ? (
                      <ActivityIndicator color={valley.selva} style={styles.remove} />
                    ) : (
                      <TouchableOpacity
                        style={styles.remove}
                        disabled={busyId !== null}
                        onPress={() => setAsking(participant)}
                        accessibilityRole="button"
                        accessibilityLabel={`Quitar a ${nameOf(participant)} del plan`}>
                        <MaterialCommunityIcons name="account-remove-outline" size={24} color="#B42318" />
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })}
            </View>
            {!closedLabel(plan) && !plan.isFull ? (
              <Button
                label="Invitar a más gente"
                icon="share-variant"
                variant="secondary"
                onPress={() => shareLink(
                  { kind: 'plan', id: plan.id },
                  `${plan.title}, ${dayShort(plan.date)} ${formatPlanTime(plan.startTime)}${plan.locationName ? `, ${plan.locationName}` : ''}. Únete en CamPlus:`,
                )}
              />
            ) : null}
          </View>
        </ScrollView>
      )}

      <ConfirmationModal
        visible={!!asking}
        title={isRequest ? '¿Rechazar la solicitud?' : '¿Quitar del plan?'}
        message={asking ? (isRequest ? `${nameOf(asking)} no entrará al plan y le avisaremos.` : `${nameOf(asking)} pierde su cupo y le avisaremos.`) : ''}
        type="danger"
        confirmText={isRequest ? 'Rechazar' : 'Quitar'}
        cancelText="Volver"
        onConfirm={confirm}
        onCancel={() => setAsking(null)}
      />
      <ErrorModal visible={!!problem} message={problem ?? ''} onClose={() => setProblem(null)} />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: valley.papel },
  loading: { paddingVertical: 80 },
  hero: { paddingLeft: 20 },
  seats: { padding: 20, paddingBottom: 4, gap: 8 },
  spots: { fontSize: 15, fontWeight: '600', color: valley.selva },
  section: { paddingHorizontal: 20, paddingTop: 20, gap: 12 },
  title: { fontSize: 26, fontWeight: '800', color: valley.tinta, letterSpacing: -0.3 },
  request: { padding: 16, gap: 14, borderRadius: 4, borderBottomRightRadius: 34, backgroundColor: '#FFFFFF' },
  requestName: { flex: 1, fontSize: 20, lineHeight: 23, fontWeight: '800', color: valley.tinta },
  actions: { flexDirection: 'row', gap: 10 },
  action: { flex: 1, paddingHorizontal: 8 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  list: { borderRadius: 4, backgroundColor: '#FFFFFF' },
  row: { minHeight: 66, paddingLeft: 16, paddingRight: 8, paddingVertical: 10 },
  divider: { borderTopWidth: 1, borderTopColor: '#EEF1EF' },
  name: { fontSize: 17, fontWeight: '700', color: valley.tinta },
  role: { fontSize: 14, color: '#4C5A53' },
  remove: { width: 48, height: 46, alignItems: 'center', justifyContent: 'center' },
});
