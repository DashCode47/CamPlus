import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import { Modal } from '../../../../components/ui/Modal';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { LoadError } from '../../../../components/LoadError';
import { Button } from '../../../../components/ui/Button';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { thud } from '../../../../core/utils/haptics';
import { shareLink } from '../../../../services/deep-links';
import { ReportLink } from '../../../reports/presentation/components/ReportLink';
import { BlockLink } from '../../../blocks/presentation/components/BlockLink';
import { DialogHost } from '../../../../components/Dialog';
import { Avatar } from '../../../trips/presentation/components/Avatar';
import { usePlanComments } from '../hooks/usePlanComments';
import { usePlanDetailSheet } from '../hooks/usePlanDetailSheet';
import { categoryMeta, closedLabel, dayHeading, dayShort, formatPlanTime, pendingRequests, requestsLabel, spotsLabel } from '../utils/plan-format';
import { PlanCommentPreview } from './PlanCommentPreview';
import { PlanHero } from './PlanHero';
import { PlanSeats } from './PlanSeats';

interface PlanDetailSheetProps {
  planId: string | null;
  visible: boolean;
  onClose: () => void;
  /** False when it could not be done. */
  onJoin: (leave: boolean) => Promise<boolean>;
  onViewComments: (planId: string, planTitle: string) => void;
  onManage: (planId: string) => void;
}

export const PlanDetailSheet: React.FC<PlanDetailSheetProps> = ({ planId, visible, onClose, onJoin, onViewComments, onManage }) => {
  const insets = useSafeAreaInsets();
  const { plan, failed, joining, problem, load, joinOrLeave } = usePlanDetailSheet(planId, visible, onJoin);
  const canComment = !!(plan?.isParticipating || plan?.isCreator);
  const { comments, totalCount, loading: commentsLoading } = usePlanComments({
    planId,
    enabled: visible && canComment,
    previewLimit: 3,
  });

  const pending = plan ? pendingRequests(plan) : 0;
  const closed = plan ? closedLabel(plan) : null;
  const canJoin = !!plan && !closed && !canComment && !plan.isRequested && !plan.isFull;

  const join = () => {
    thud();
    joinOrLeave();
  };

  const openComments = () => {
    if (!plan) {return;}
    onClose();
    onViewComments(plan.id, plan.title);
  };

  const share = () => {
    if (!plan) {return;}
    shareLink(
      { kind: 'plan', id: plan.id },
      `${plan.title}, ${dayShort(plan.date)} ${formatPlanTime(plan.startTime)}${plan.locationName ? `, ${plan.locationName}` : ''}. Únete en CamPlus:`,
    );
  };

  const mainAction = () => {
    if (!plan) {return null;}
    if (plan.isCreator) {
      return (
        <Button
          style={styles.flex}
          label={pending > 0 ? `Revisar ${requestsLabel(pending)}` : 'Ver participantes'}
          icon={pending > 0 ? 'account-clock-outline' : 'account-group'}
          onPress={() => onManage(plan.id)}
        />
      );
    }
    if (canJoin) {
      return <Button style={styles.flex} label={plan.requiresApproval ? 'Pedir unirme' : 'Unirme'} onPress={join} loading={joining} />;
    }
    const [icon, label] = closed
      ? ['calendar-remove-outline', closed === 'Cancelado' ? 'Este plan se canceló' : 'Este plan ya pasó']
      : plan.isParticipating
        ? ['check', 'Estás dentro']
        : plan.isRequested
          ? ['clock-outline', 'Solicitud enviada']
          : ['account-group', 'Plan lleno'];
    return (
      <View style={[styles.status, styles.flex]}>
        <MaterialCommunityIcons name={icon} size={22} color={valley.selva} />
        <Text style={styles.statusText}>{label}</Text>
      </View>
    );
  };

  const ink = categoryMeta(plan?.category).ink;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar">
        <View style={styles.backdrop} />
      </TouchableWithoutFeedback>

      <View style={styles.sheet}>
        {!plan ? (
          <View style={styles.waiting}>
            {failed ? <LoadError what="este plan" onRetry={load} /> : <ActivityIndicator size="large" color={valley.selva} />}
          </View>
        ) : (
          <>
            <ScrollView showsVerticalScrollIndicator={false}>
              <PlanHero
                category={plan.category}
                when={`${dayHeading(plan.date)}, ${formatPlanTime(plan.startTime)}${plan.endTime ? ` a ${formatPlanTime(plan.endTime)}` : ''}`}
                title={plan.title}
                place={plan.locationName}>
                <View style={styles.creator}>
                  <Avatar name={plan.creator?.name} url={plan.creator?.avatarUrl} size={32} />
                  <Text style={[styles.creatorText, { color: ink }]}>
                    {plan.isCreator ? 'Organizas tú' : `Organiza ${plan.creator?.name || 'un estudiante'}`}
                  </Text>
                </View>
              </PlanHero>

              <View style={styles.body}>
                {plan.description ? <Text style={styles.description}>{plan.description}</Text> : null}

                <Text style={styles.going} accessibilityRole="header">
                  {plan.maxParticipants
                    ? `Van ${plan.participantsCount || 0} de ${plan.maxParticipants}`
                    : `Van ${plan.participantsCount || 0}`}
                </Text>
                <PlanSeats plan={plan} size={31} people={10} />
                <Text style={styles.spots}>{spotsLabel(plan)}</Text>

                <PlanCommentPreview
                  comments={comments}
                  totalCount={totalCount}
                  loading={commentsLoading}
                  canComment={canComment}
                  onViewAll={openComments}
                  onJoinToComment={canJoin && !joining ? join : undefined}
                />
                {!plan.isCreator ? (
                  <>
                    <ReportLink target="PLAN" id={plan.id} />
                    <BlockLink person={{ id: plan.creatorId, name: plan.creator?.name }} onBlocked={onClose} />
                  </>
                ) : null}
              </View>
            </ScrollView>

            <View style={[styles.footer, { paddingBottom: insets.bottom + 10 }]}>
              {problem ? <Text style={styles.problem} accessibilityRole="alert">{problem}</Text> : null}
              <View style={styles.actions}>
                {mainAction()}
                {!closed ? (
                  <TouchableOpacity style={styles.share} onPress={share} accessibilityRole="button" accessibilityLabel="Compartir plan" activeOpacity={0.8}>
                    <MaterialCommunityIcons name="share-variant" size={24} color={valley.tinta} />
                  </TouchableOpacity>
                ) : null}
              </View>
              {!plan.isCreator && !closed && (plan.isParticipating || plan.isRequested) ? (
                <TouchableOpacity style={styles.leave} onPress={joinOrLeave} disabled={joining} accessibilityRole="button">
                  {joining
                    ? <ActivityIndicator size="small" color="#B42318" />
                    : <Text style={styles.leaveText}>{plan.isRequested ? 'Retirar solicitud' : 'Salir del plan'}</Text>}
                </TouchableOpacity>
              ) : null}
            </View>
          </>
        )}

        <TouchableOpacity style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar">
          <MaterialCommunityIcons name="close" size={24} color={plan ? ink : valley.tinta} />
        </TouchableOpacity>
      </View>
      <DialogHost active={visible} />
    </Modal>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(4,19,12,0.5)' },
  sheet: {
    marginTop: 'auto',
    maxHeight: '88%',
    borderTopLeftRadius: 6,
    borderTopRightRadius: 48,
    overflow: 'hidden',
    backgroundColor: valley.papel,
  },
  waiting: { minHeight: 320, justifyContent: 'center' },
  close: { position: 'absolute', top: 12, right: 16, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  creator: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16 },
  creatorText: { flexShrink: 1, fontSize: 16, fontWeight: '600' },
  body: { padding: 20 },
  description: { fontSize: 17, lineHeight: 24, color: '#33413A', marginBottom: 20 },
  going: { fontSize: 26, fontWeight: '800', color: valley.tinta, letterSpacing: -0.3, marginBottom: 10 },
  spots: { fontSize: 15, fontWeight: '600', color: valley.selva, marginTop: 8 },
  footer: { paddingHorizontal: 20, paddingTop: 12 },
  problem: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: '#B42318', marginBottom: 10 },
  actions: { flexDirection: 'row', gap: 10 },
  status: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#DCEBE3',
  },
  statusText: { flexShrink: 1, fontSize: 16, fontWeight: '700', color: valley.selva },
  share: { width: 56, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 6, borderTopRightRadius: 24, backgroundColor: valley.maiz },
  leave: { minHeight: 46, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  leaveText: { fontSize: 15, fontWeight: '700', color: '#B42318' },
});
