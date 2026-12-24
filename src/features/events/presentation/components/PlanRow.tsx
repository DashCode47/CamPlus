import React from 'react';
import { View, StyleSheet, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../../../config/colors';
import { FONT_FAMILY } from '../../../../config/globalStyles';
import { Plan, PlanParticipantStatus } from '../../domain/entities/plan.entity';
import { categoryMeta, formatPlanTime, pendingRequests, requestsLabel, spotsLeft } from '../utils/plan-format';
import { Text } from '../../../../components/ui/Text';
import { cardSummary } from '../../../../core/utils/a11y';

interface PlanRowProps {
  plan: Plan;
  joining?: boolean;
  onPress: () => void;
  onJoin: () => void;
}

type ActionKind = 'review' | 'mine' | 'in' | 'requested' | 'full' | 'request' | 'join';

const actionFor = (plan: Plan): ActionKind => {
  if (plan.isCreator) {return pendingRequests(plan) > 0 ? 'review' : 'mine';}
  if (plan.isParticipating) {return 'in';}
  if (plan.isRequested) {return 'requested';}
  if (plan.isFull) {return 'full';}
  return plan.requiresApproval ? 'request' : 'join';
};

const ACTION_LABEL: Record<ActionKind, string> = {
  review: 'Solicitudes',
  mine: 'Tuyo',
  in: 'Dentro',
  requested: 'Enviada',
  full: 'Lleno',
  request: 'Pedir',
  join: 'Unirme',
};

/**
 * One plan in the feed: what, when, where and how many spots are left, with
 * the join action on the row itself so joining is a single tap.
 */
export const PlanRow: React.FC<PlanRowProps> = ({ plan, joining, onPress, onJoin }) => {
  const meta = categoryMeta(plan.category);
  const kind = actionFor(plan);
  const left = spotsLeft(plan);
  // Pending requests are not in the plan yet, so they don't show as attendees.
  const avatars = (plan.participants ?? [])
    .filter(p => p.leftAt === null && p.status === PlanParticipantStatus.APPROVED && p.user)
    .slice(0, 3);
  const actionable = kind === 'join' || kind === 'request';
  const actionLabel = kind === 'review' ? requestsLabel(pendingRequests(plan)) : ACTION_LABEL[kind];

  let spotsText = 'Sin límite de cupos';
  if (left !== null) {
    spotsText = left === 0 ? 'Sin cupos' : left === 1 ? 'Queda 1 cupo' : `Quedan ${left} cupos`;
  }

  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.85} accessible={false}>
      <View style={[styles.tile, { backgroundColor: meta.tint }]}>
        <Text style={styles.emoji}>{meta.emoji}</Text>
      </View>

      <View
        style={styles.body}
        {...cardSummary([plan.title, formatPlanTime(plan.startTime), plan.locationName, spotsText].filter(Boolean).join(', '), onPress)}>
        <Text style={styles.title} numberOfLines={1}>{plan.title}</Text>
        <View style={styles.metaRow}>
          <MaterialCommunityIcons name="clock-outline" size={13} color="#6B7280" />
          <Text style={styles.metaText}>{formatPlanTime(plan.startTime)}</Text>
          {!!plan.locationName && (
            <>
              <Text style={styles.dot}>·</Text>
              <MaterialCommunityIcons name="map-marker-outline" size={13} color="#6B7280" />
              <Text style={[styles.metaText, styles.shrink]} numberOfLines={1}>{plan.locationName}</Text>
            </>
          )}
        </View>
        <View style={styles.metaRow}>
          {avatars.length > 0 && (
            <View style={styles.avatars}>
              {avatars.map((p, i) => (
                p.user?.avatarUrl ? (
                  <Image key={p.id} source={{ uri: p.user.avatarUrl }} style={[styles.avatar, i > 0 && styles.avatarOverlap]} />
                ) : (
                  <View key={p.id} style={[styles.avatar, styles.avatarEmpty, i > 0 && styles.avatarOverlap]}>
                    <Text style={styles.avatarInitial}>{p.user?.name?.charAt(0).toUpperCase() ?? '?'}</Text>
                  </View>
                )
              ))}
            </View>
          )}
          <Text style={[styles.spots, left === 0 && styles.spotsFull]}>{spotsText}</Text>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.action, actionable ? styles.actionPrimary : styles.actionQuiet, kind === 'in' && styles.actionIn, kind === 'review' && styles.actionReview]}
        onPress={actionable ? onJoin : onPress}
        disabled={joining}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        accessibilityRole="button"
        accessibilityLabel={`${actionLabel}: ${plan.title}`}
        activeOpacity={0.8}>
        {joining ? (
          <ActivityIndicator size="small" color={colors.white} />
        ) : (
          <>
            {kind === 'in' && <MaterialCommunityIcons name="check" size={14} color={colors.primary} />}
            {kind === 'requested' && <MaterialCommunityIcons name="clock-outline" size={14} color="#B45309" />}
            {kind === 'review' && <MaterialCommunityIcons name="account-clock-outline" size={14} color="#B45309" />}
            <Text style={[
              styles.actionText,
              actionable && styles.actionTextPrimary,
              (kind === 'requested' || kind === 'review') && styles.actionTextRequested,
            ]}>
              {actionLabel}
            </Text>
          </>
        )}
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E8EEEB',
  },
  tile: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 24 },
  body: { flex: 1, minWidth: 0, gap: 3 },
  title: {
    fontSize: 16,
    fontFamily: FONT_FAMILY.BOLD,
    color: colors.primaryDark,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 13, fontFamily: FONT_FAMILY.MEDIUM, color: '#6B7280' },
  shrink: { flexShrink: 1 },
  dot: { fontSize: 13, color: colors.textMuted, marginHorizontal: 2 },
  avatars: { flexDirection: 'row', marginRight: 4 },
  avatar: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: colors.white },
  avatarOverlap: { marginLeft: -6 },
  avatarEmpty: { backgroundColor: '#D1FAE5', alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { fontSize: 9, fontFamily: FONT_FAMILY.BOLD, color: colors.primary },
  spots: { fontSize: 12, fontFamily: FONT_FAMILY.SEMI_BOLD, color: colors.primary },
  spotsFull: { color: colors.textMuted },
  action: {
    minWidth: 76,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  actionPrimary: { backgroundColor: colors.primary },
  actionQuiet: { backgroundColor: '#F1F5F3' },
  actionIn: { backgroundColor: '#E3F4EA' },
  actionReview: { backgroundColor: '#FEF3C7' },
  actionText: { fontSize: 13, fontFamily: FONT_FAMILY.BOLD, color: '#6B7280' },
  actionTextPrimary: { color: colors.white },
  actionTextRequested: { color: '#B45309' },
});
