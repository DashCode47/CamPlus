import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Image,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors } from '../../../../config/colors';
import { FONT_FAMILY } from '../../../../config/globalStyles';
import { Plan, PlanParticipant, PlanParticipantRole, PlanParticipantStatus } from '../../domain/entities/plan.entity';
import { usePlanStore } from '../store/plan.store';
import { EventStackParamList } from '../../../../navigation/types';
import { ConfirmationModal } from '../../../../components/modals/ConfirmationModal';
import { SuccessModal } from '../../../../components/modals/SuccessModal';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { Text } from '../../../../components/ui/Text';

type NavigationProp = NativeStackNavigationProp<EventStackParamList>;
type ScreenRouteProp = RouteProp<EventStackParamList, 'ManagePlanParticipants'>;

export const ManagePlanParticipantsScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<ScreenRouteProp>();
  const { planId } = route.params;

  const [plan, setPlan] = useState<Plan | null>(null);
  const [participants, setParticipants] = useState<PlanParticipant[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const [confirmModal, setConfirmModal] = useState<{
    visible: boolean;
    title: string;
    message: string;
    confirmText?: string;
    onConfirm: () => void;
  }>({ visible: false, title: '', message: '', onConfirm: () => { } });

  const [successModal, setSuccessModal] = useState<{
    visible: boolean;
    title: string;
    message: string;
  }>({ visible: false, title: '', message: '' });

  const { fetchPlanById, approveParticipant, removeParticipant } = usePlanStore();

  const fetchData = useCallback(async () => {
    try {
      const planData = await fetchPlanById(planId);
      if (planData) {
        setPlan(planData);
        setParticipants(planData.participants || []);
      }
    } catch (error) {
      console.error('Error fetching plan data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [planId, fetchPlanById]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleRemoveParticipant = (participant: PlanParticipant) => {
    const name = participant.user?.name || 'este participante';
    setConfirmModal({
      visible: true,
      title: 'Quitar participante',
      message: `¿Estás seguro de que deseas remover a ${name} del plan?`,
      onConfirm: async () => {
        setConfirmModal(prev => ({ ...prev, visible: false }));
        setActionLoading(participant.id);
        try {
          const success = await removeParticipant(planId, participant.userId);
          if (success) {
            setSuccessModal({
              visible: true,
              title: 'Participante quitado',
              message: `${name} ha sido removido del plan.`,
            });
            fetchData();
          }
        } catch (error) {
          console.error('Error removing participant:', error);
        } finally {
          setActionLoading(null);
        }
      },
    });
  };

  const handleApproveParticipant = async (participant: PlanParticipant) => {
    const name = participant.user?.name || 'este participante';
    setActionLoading(participant.id);
    try {
      const success = await approveParticipant(planId, participant.userId);
      if (success) {
        setSuccessModal({
          visible: true,
          title: 'Solicitud aprobada',
          message: `${name} ahora forma parte del plan.`,
        });
        fetchData();
      }
    } catch (error) {
      console.error('Error approving participant:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectParticipant = (participant: PlanParticipant) => {
    const name = participant.user?.name || 'este participante';
    setConfirmModal({
      visible: true,
      title: 'Rechazar solicitud',
      message: `¿Rechazar la solicitud de ${name}?`,
      confirmText: 'Rechazar',
      onConfirm: async () => {
        setConfirmModal(prev => ({ ...prev, visible: false }));
        setActionLoading(participant.id);
        try {
          const success = await removeParticipant(planId, participant.userId);
          if (success) {
            fetchData();
          }
        } catch (error) {
          console.error('Error rejecting participant:', error);
        } finally {
          setActionLoading(null);
        }
      },
    });
  };

  const allActive = participants.filter(p => p.leftAt === null);
  const pendingParticipants = allActive.filter(p => p.status === PlanParticipantStatus.PENDING);
  const activeParticipants = allActive.filter(p => p.status === PlanParticipantStatus.APPROVED);
  const participantCount = activeParticipants.length;
  const availableSpots = plan?.maxParticipants
    ? Math.max(plan.maxParticipants - participantCount, 0)
    : null;

  if (loading) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Participantes" onBack={() => navigation.goBack()} />
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <ScreenHeader title="Participantes" onBack={() => navigation.goBack()} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        showsVerticalScrollIndicator={false}>

        {/* Plan info */}
        {plan && (
          <View style={styles.planInfo}>
            <Text style={styles.planTitle}>{plan.title}</Text>
          </View>
        )}

        {/* Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{participantCount}</Text>
            <Text style={styles.statLabel}>Participantes</Text>
          </View>
          {availableSpots !== null && (
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{availableSpots}</Text>
              <Text style={styles.statLabel}>Lugares disponibles</Text>
            </View>
          )}
        </View>

        {/* Pending requests */}
        {pendingParticipants.length > 0 && (
          <View style={[styles.participantsList, styles.sectionSpacing]}>
            <Text style={styles.sectionTitle}>
              Solicitudes pendientes ({pendingParticipants.length})
            </Text>
            {pendingParticipants.map((participant) => {
              const isActing = actionLoading === participant.id;
              return (
                <View key={participant.id} style={[styles.participantCard, styles.pendingCard]}>
                  <View style={styles.participantInfo}>
                    {participant.user?.avatarUrl ? (
                      <Image
                        source={{ uri: participant.user.avatarUrl }}
                        style={styles.participantAvatar}
                      />
                    ) : (
                      <View style={styles.participantAvatarPlaceholder}>
                        <MaterialCommunityIcons name="account" size={20} color={colors.textMuted} />
                      </View>
                    )}
                    <Text style={styles.participantName}>
                      {participant.user?.name || 'Usuario'}
                    </Text>
                  </View>
                  {isActing ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <View style={styles.pendingActions}>
                      <TouchableOpacity
                        style={styles.rejectButton}
                        onPress={() => handleRejectParticipant(participant)}
                        activeOpacity={0.7} accessibilityRole="button" accessibilityLabel="Rechazar">
                        <MaterialCommunityIcons name="close" size={18} color="#F44336" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.approveButton}
                        onPress={() => handleApproveParticipant(participant)}
                        activeOpacity={0.7} accessibilityRole="button" accessibilityLabel="Aprobar">
                        <MaterialCommunityIcons name="check" size={18} color={colors.primary} />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {/* Participants list */}
        {activeParticipants.length === 0 ? (
          <View style={styles.centerContainer}>
            <MaterialCommunityIcons name="account-group-outline" size={64} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>Sin participantes</Text>
            <Text style={styles.emptySubtitle}>
              Aún no se ha unido nadie a este plan
            </Text>
          </View>
        ) : (
          <View style={styles.participantsList}>
            <Text style={styles.sectionTitle}>
              {activeParticipants.length} participante{activeParticipants.length !== 1 ? 's' : ''}
            </Text>
            {activeParticipants.map((participant) => {
              const isCreator = participant.role === PlanParticipantRole.CREATOR;
              const isRemoving = actionLoading === participant.id;

              return (
                <View key={participant.id} style={styles.participantCard}>
                  <View style={styles.participantInfo}>
                    {participant.user?.avatarUrl ? (
                      <Image
                        source={{ uri: participant.user.avatarUrl }}
                        style={styles.participantAvatar}
                      />
                    ) : (
                      <View style={styles.participantAvatarPlaceholder}>
                        <MaterialCommunityIcons name="account" size={20} color={colors.textMuted} />
                      </View>
                    )}
                    <View style={styles.participantDetails}>
                      <Text style={styles.participantName}>
                        {participant.user?.name || 'Usuario'}
                      </Text>
                      {isCreator && (
                        <View style={styles.creatorBadge}>
                          <MaterialCommunityIcons name="crown" size={12} color="#F59E0B" />
                          <Text style={styles.creatorBadgeText}>Organizador</Text>
                        </View>
                      )}
                    </View>
                  </View>

                  {!isCreator && (
                    isRemoving ? (
                      <ActivityIndicator size="small" color="#F44336" />
                    ) : (
                      <TouchableOpacity
                        style={styles.removeButton}
                        onPress={() => handleRemoveParticipant(participant)}
                        activeOpacity={0.7} accessibilityRole="button" accessibilityLabel="Quitar del plan">
                        <MaterialCommunityIcons name="account-remove" size={18} color="#F44336" />
                      </TouchableOpacity>
                    )
                  )}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Modals */}
      <ConfirmationModal
        visible={confirmModal.visible}
        title={confirmModal.title}
        message={confirmModal.message}
        type="danger"
        icon="alert-circle"
        confirmText={confirmModal.confirmText ?? 'Remover'}
        cancelText="Cancelar"
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal(prev => ({ ...prev, visible: false }))}
      />
      <SuccessModal
        visible={successModal.visible}
        title={successModal.title}
        message={successModal.message}
        onClose={() => setSuccessModal(prev => ({ ...prev, visible: false }))}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  centerContainer: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Plan info
  planInfo: {
    marginBottom: 16,
  },
  planTitle: {
    fontSize: 18,
    fontFamily: FONT_FAMILY.BOLD,
    color: colors.primaryDark,
  },

  // Stats
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  statNumber: {
    fontSize: 28,
    fontFamily: FONT_FAMILY.BOLD,
    color: colors.primary,
  },
  statLabel: {
    fontSize: 13,
    fontFamily: FONT_FAMILY.MEDIUM,
    color: '#6B7280',
    marginTop: 4,
  },

  // Empty
  emptyTitle: {
    fontSize: 18,
    fontFamily: FONT_FAMILY.BOLD,
    color: colors.primaryDark,
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: FONT_FAMILY.REGULAR,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 8,
  },

  // Participants list
  participantsList: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: FONT_FAMILY.BOLD,
    color: colors.primaryDark,
    marginBottom: 4,
  },
  participantCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  participantInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  participantAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  participantAvatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  participantDetails: {
    marginLeft: 12,
    flex: 1,
  },
  participantName: {
    fontSize: 15,
    fontFamily: FONT_FAMILY.BOLD,
    color: colors.primaryDark,
  },
  creatorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  creatorBadgeText: {
    fontSize: 12,
    fontFamily: FONT_FAMILY.MEDIUM,
    color: '#B45309',
  },
  removeButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionSpacing: {
    marginBottom: 24,
  },
  pendingCard: {
    borderColor: 'rgba(247, 182, 52, 0.3)',
    borderWidth: 1.5,
    backgroundColor: 'rgba(247, 182, 52, 0.04)',
  },
  pendingActions: {
    flexDirection: 'row',
    gap: 8,
  },
  rejectButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  approveButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(16, 90, 57, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(16, 90, 57, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
