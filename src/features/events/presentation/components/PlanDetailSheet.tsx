import React from 'react';
import {
  View,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  ScrollView,
  Image,
  ActivityIndicator,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ReportLink } from '../../../reports/presentation/components/ReportLink';
import { colors } from '../../../../config/colors';
import { FONT_FAMILY } from '../../../../config/globalStyles';
import { usePlanDetailSheet } from '../hooks/usePlanDetailSheet';
import { PlanCategory, PlanParticipant } from '../../domain/entities/plan.entity';
import { PlanCommentPreview } from './PlanCommentPreview';
import { usePlanComments } from '../hooks/usePlanComments';
import { dayShort, pendingRequests, requestsLabel } from '../utils/plan-format';
import { shareLink } from '../../../../services/deep-links';
import { Text } from '../../../../components/ui/Text';

interface PlanDetailSheetProps {
  planId: string | null;
  visible: boolean;
  onClose: () => void;
  onJoin: (leave: boolean) => Promise<void> | void;
  onViewComments?: (planId: string, planTitle: string) => void;
  onManage?: (planId: string) => void;
}

const getCategoryLabel = (category: PlanCategory): string => {
  const labels: Record<PlanCategory, string> = {
    [PlanCategory.CAFE]: 'Café',
    [PlanCategory.FIESTA]: 'Fiesta',
    [PlanCategory.ESTUDIO]: 'Estudio',
    [PlanCategory.DEPORTE]: 'Deporte',
    [PlanCategory.CINE]: 'Cine',
    [PlanCategory.MUSICA]: 'Música',
    [PlanCategory.VIDEOJUEGOS]: 'Videojuegos',
    [PlanCategory.VIAJE]: 'Viaje',
    [PlanCategory.COMIDA]: 'Comida',
    [PlanCategory.OTRO]: 'Otro',
  };
  return labels[category] || 'Otro';
};

export const PlanDetailSheet: React.FC<PlanDetailSheetProps> = ({
  planId,
  visible,
  onClose,
  onJoin,
  onViewComments,
  onManage,
}) => {
  const insets = useSafeAreaInsets();
  const {
    plan,
    joiningLoading,
    handleClose,
    handleJoinPress,
    getCategoryEmoji,
    formatTime,
    formatDate,
    displayParticipants,
    additionalCount,
  } = usePlanDetailSheet(planId, visible, onClose, onJoin);

  const canComment = !!(plan?.isParticipating || plan?.isCreator);
  const pending = plan ? pendingRequests(plan) : 0;

  const { comments, totalCount: commentsTotal, loading: commentsLoading } = usePlanComments({
    planId,
    enabled: visible && canComment,
    previewLimit: 3,
  });

  const handleViewComments = () => {
    if (planId && plan && onViewComments) {
      onViewComments(planId, plan.title);
      setTimeout(() => handleClose(), 100);
    }
  };

  if (!plan) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      {/* Backdrop — tapping it closes the sheet */}
      <TouchableWithoutFeedback onPress={handleClose}>
        <View style={styles.backdrop} />
      </TouchableWithoutFeedback>

      {/* Sheet — sits at the bottom, no gesture wrappers that compete with scroll */}
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>

        {/* Drag Handle */}
        <View style={styles.dragHandleContainer}>
          <View style={styles.dragHandle} />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.avatarContainer}>
              <View style={styles.avatar}>
                <Text style={styles.emojiText}>{getCategoryEmoji(plan.category)}</Text>
              </View>
            </View>

            <View style={styles.storeInfo}>
              <View style={styles.categoryChip}>
                <Text style={styles.categoryText}>
                  {getCategoryLabel(plan.category as PlanCategory)}
                </Text>
              </View>

              <Text style={styles.storeName}>{plan.title}</Text>

              <View style={styles.organizerRow}>
                {plan.creator?.avatarUrl ? (
                  <Image source={{ uri: plan.creator.avatarUrl }} style={styles.miniAvatar} />
                ) : (
                  <View style={styles.miniAvatarPlaceholder}>
                    <MaterialCommunityIcons name="account" size={12} color={colors.primary} />
                  </View>
                )}
                <Text style={styles.storeSubtitle}>
                  Organizado por {plan.creator?.name || 'Usuario'}
                </Text>
              </View>
            </View>
          </View>

          {/* Description */}
          {plan.description && (
            <View style={styles.descriptionContainer}>
              <Text style={styles.description}>{plan.description}</Text>
            </View>
          )}

          {/* When and where, in one line */}
          <View style={styles.infoChips}>
            <View style={styles.infoChip}>
              <MaterialCommunityIcons name="calendar-blank-outline" size={16} color={colors.primary} />
              <Text style={styles.infoChipText}>{dayShort(plan.date)} · {formatDate(plan.date)}</Text>
            </View>
            <View style={styles.infoChip}>
              <MaterialCommunityIcons name="clock-outline" size={16} color={colors.primary} />
              <Text style={styles.infoChipText}>
                {formatTime(plan.startTime)}{plan.endTime ? ` – ${formatTime(plan.endTime)}` : ''}
              </Text>
            </View>
            {!!plan.locationName && (
              <View style={[styles.infoChip, styles.infoChipShrink]}>
                <MaterialCommunityIcons name="map-marker-outline" size={16} color={colors.primary} />
                <Text style={styles.infoChipText} numberOfLines={1}>{plan.locationName}</Text>
              </View>
            )}
          </View>

          {/* Participants */}
          <View style={styles.participantsSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                {plan.maxParticipants
                  ? `Van ${plan.participantsCount || 0} de ${plan.maxParticipants}`
                  : `Van ${plan.participantsCount || 0}`}
              </Text>
              {!!plan.maxParticipants && (
                <Text style={styles.participantsCount}>
                  {plan.isFull ? 'Lleno' : freeSpotsLabel(Math.max(plan.maxParticipants - (plan.participantsCount || 0), 0))}
                </Text>
              )}
            </View>
            {!!plan.maxParticipants && (
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.min(100, ((plan.participantsCount || 0) / plan.maxParticipants) * 100)}%` },
                  ]}
                />
              </View>
            )}

            <View style={styles.avatarsContainer}>
              {displayParticipants.map((participant: PlanParticipant, index: number) => (
                <View
                  key={participant.id}
                  style={[styles.attendeeAvatar, { marginLeft: index > 0 ? -12 : 0 }]}>
                  {participant.user?.avatarUrl ? (
                    <Image source={{ uri: participant.user.avatarUrl }} style={styles.attendeeAvatarImage} />
                  ) : (
                    <View style={styles.attendeeAvatarPlaceholder}>
                      <MaterialCommunityIcons name="account" size={20} color={colors.primary} />
                    </View>
                  )}
                </View>
              ))}
              {additionalCount > 0 && (
                <View style={[styles.attendeeAvatar, styles.avatarCounter]}>
                  <Text style={styles.counterText}>+{additionalCount}</Text>
                </View>
              )}
              {(plan.participantsCount || 0) === 0 && (
                <Text style={styles.emptyText}>Sé el primero en unirte</Text>
              )}
            </View>
          </View>

          {/* Comments Preview */}
          <PlanCommentPreview
            comments={comments}
            totalCount={commentsTotal}
            loading={commentsLoading}
            canComment={canComment}
            onViewAll={handleViewComments}
            onJoinToComment={handleJoinPress}
          />
          {!plan.isCreator && <ReportLink target="PLAN" id={plan.id} />}
        </ScrollView>

        {/* CTA: join / you're in / yours, plus share */}
        <View style={styles.ctaContainer}>
          <View style={styles.ctaRow}>
            {plan.isCreator ? (
              // The organizer's way in to approve requests and manage who's going.
              <TouchableOpacity
                style={[styles.ctaButton, pending > 0 ? styles.ctaButtonRequested : styles.ctaStatus]}
                onPress={() => onManage?.(plan.id)}
                disabled={!onManage}
                activeOpacity={0.85}>
                <MaterialCommunityIcons
                  name={pending > 0 ? 'account-clock-outline' : 'crown'}
                  size={20}
                  color={pending > 0 ? '#B45309' : colors.primary}
                />
                <Text style={[styles.ctaButtonText, pending > 0 ? styles.ctaButtonTextRequested : styles.ctaStatusText]}>
                  {pending > 0 ? `Revisar ${requestsLabel(pending)}` : 'Organizas tú · Gestionar'}
                </Text>
              </TouchableOpacity>
            ) : plan.isParticipating ? (
              <View style={[styles.ctaButton, styles.ctaStatus]}>
                <MaterialCommunityIcons name="check-circle" size={20} color={colors.primary} />
                <Text style={[styles.ctaButtonText, styles.ctaStatusText]}>Estás dentro</Text>
              </View>
            ) : (
              <TouchableOpacity
                style={[
                  styles.ctaButton,
                  plan.isRequested && styles.ctaButtonRequested,
                  plan.isFull && !plan.isRequested && styles.ctaButtonDisabled,
                ]}
                onPress={handleJoinPress}
                disabled={joiningLoading || plan.isRequested || plan.isFull}
                activeOpacity={0.9}
              >
                {joiningLoading ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : plan.isRequested ? (
                  <>
                    <MaterialCommunityIcons name="clock-outline" size={20} color="#B45309" />
                    <Text style={[styles.ctaButtonText, styles.ctaButtonTextRequested]}>Solicitud enviada</Text>
                  </>
                ) : (
                  <>
                    {!plan.isFull && (
                      <MaterialCommunityIcons
                        name={plan.requiresApproval ? 'send' : 'hand-wave'}
                        size={20}
                        color={colors.white}
                      />
                    )}
                    <Text style={[styles.ctaButtonText, plan.isFull && styles.ctaButtonTextDisabled]}>
                      {plan.isFull ? 'Plan lleno' : plan.requiresApproval ? 'Pedir unirme' : 'Unirme'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.shareButton}
              onPress={() => shareLink(
                { kind: 'plan', id: plan.id },
                `${plan.title} · ${dayShort(plan.date)} ${formatTime(plan.startTime)}`
                  + `${plan.locationName ? ` · ${plan.locationName}` : ''}. Únete en CamPlus:`,
              )}
              accessibilityLabel="Compartir plan"
              activeOpacity={0.8}>
              <MaterialCommunityIcons name="share-variant-outline" size={22} color={colors.primary} />
            </TouchableOpacity>
          </View>
          {plan.isParticipating && !plan.isCreator && (
            <TouchableOpacity
              style={styles.leaveLink}
              onPress={handleJoinPress}
              disabled={joiningLoading}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              {joiningLoading
                ? <ActivityIndicator size="small" color="#EF4444" />
                : <Text style={styles.leaveLinkText}>Salir del plan</Text>}
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(20, 20, 20, 0.6)',
  },
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 48,
    borderTopRightRadius: 48,
    maxHeight: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.1,
    shadowRadius: 40,
    elevation: 10,
  },
  dragHandleContainer: {
    width: '100%',
    alignItems: 'center',
    paddingTop: 16,
    paddingBottom: 8,
  },
  dragHandle: {
    width: 48,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#D1D5DB',
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 100,
    gap: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
  },
  avatarContainer: {
    position: 'relative',
    flexShrink: 0,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 32,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  emojiText: {
    fontSize: 40,
  },
  storeInfo: {
    flex: 1,
    paddingTop: 4,
  },
  categoryContainer: {
    marginBottom: 4,
  },
  categoryChip: {
    backgroundColor: 'rgba(46, 238, 130, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  categoryText: {
    color: '#104e33',
    fontSize: 12,
    fontFamily: FONT_FAMILY.BOLD,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  storeName: {
    fontSize: 24,
    fontFamily: FONT_FAMILY.BOLD,
    color: '#111814',
    lineHeight: 30,
  },
  organizerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 6,
  },
  miniAvatar: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  miniAvatarPlaceholder: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  storeSubtitle: {
    fontSize: 14,
    fontFamily: FONT_FAMILY.MEDIUM,
    color: '#6B7280',
  },
  descriptionContainer: {
    backgroundColor: '#F6F8F7',
    padding: 16,
    borderRadius: 12,
  },
  description: {
    fontSize: 15,
    fontFamily: FONT_FAMILY.MEDIUM,
    color: '#111814',
    lineHeight: 24,
  },
  infoChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  infoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EEF6F1',
  },
  infoChipShrink: { flexShrink: 1, maxWidth: '100%' },
  infoChipText: {
    fontSize: 14,
    fontFamily: FONT_FAMILY.SEMI_BOLD,
    color: '#111814',
    flexShrink: 1,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#E5ECE8',
    marginBottom: 14,
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  ctaRow: {
    flexDirection: 'row',
    gap: 10,
  },
  ctaStatus: {
    backgroundColor: '#E3F4EA',
    shadowOpacity: 0,
    elevation: 0,
  },
  ctaStatusText: { color: colors.primary },
  ctaButtonTextDisabled: { color: '#6B7280' },
  shareButton: {
    width: 54,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#D6E4DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  leaveLink: {
    alignSelf: 'center',
    marginTop: 12,
  },
  leaveLinkText: {
    fontSize: 14,
    fontFamily: FONT_FAMILY.SEMI_BOLD,
    color: '#C62F22',
  },
  participantsSection: {
    marginTop: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: FONT_FAMILY.BOLD,
    color: '#111814',
  },
  participantsCount: {
    fontSize: 14,
    fontFamily: FONT_FAMILY.BOLD,
    color: colors.primary,
  },
  avatarsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  attendeeAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
  },
  attendeeAvatarImage: {
    width: '100%',
    height: '100%',
  },
  attendeeAvatarPlaceholder: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarCounter: {
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: -12,
  },
  counterText: {
    fontSize: 13,
    fontFamily: FONT_FAMILY.BOLD,
    color: '#475569',
  },
  emptyText: {
    fontSize: 14,
    fontFamily: FONT_FAMILY.MEDIUM,
    color: colors.textMuted,
    marginLeft: 8,
  },
  ctaContainer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  ctaButton: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  ctaButtonDisabled: {
    backgroundColor: '#D1D5DB',
    shadowOpacity: 0,
    elevation: 0,
  },
  ctaButtonRequested: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    shadowOpacity: 0,
    elevation: 0,
  },
  ctaButtonText: {
    fontSize: 17,
    fontFamily: FONT_FAMILY.BOLD,
    color: colors.white,
  },
  ctaButtonTextRequested: {
    color: '#B45309',
    fontSize: 16,
  },
});

const freeSpotsLabel = (n: number) => (n === 1 ? '1 cupo libre' : `${n} cupos libres`);
