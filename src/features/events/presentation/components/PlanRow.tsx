import React from 'react';
import { View, StyleSheet, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors, valley } from '../../../../config/colors';
import { Plan, PlanParticipantStatus } from '../../domain/entities/plan.entity';
import { categoryMeta, formatPlanTime, pendingRequests, requestsLabel, spotsLeft } from '../utils/plan-format';
import { Text } from '../../../../components/ui/Text';
import { thud } from '../../../../core/utils/haptics';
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

/** Beyond this many, the seats don't fit and the text is enough. */
const MAX_SEATS = 12;

/**
 * One plan in the feed: what, when, where and which seats are taken, with
 * the join action on the row itself so joining is a single tap.
 */
export const PlanRow: React.FC<PlanRowProps> = ({ plan, joining, onPress, onJoin }) => {
  const meta = categoryMeta(plan.category);
  const kind = actionFor(plan);
  const left = spotsLeft(plan);
  // Pending requests are not in the plan yet, so they don't show as attendees.
  const avatars = (plan.participants ?? [])
    .filter(p => p.leftAt === null && p.status === PlanParticipantStatus.APPROVED && p.user)
    .slice(0, 4);
  const actionable = kind === 'join' || kind === 'request';
  const actionLabel = kind === 'review' ? requestsLabel(pendingRequests(plan)) : ACTION_LABEL[kind];

  let spotsText = 'Sin límite de cupos';
  if (left !== null) {
    spotsText = left === 0 ? 'Sin cupos' : left === 1 ? 'Queda 1 cupo' : `Quedan ${left} cupos`;
  }

  // One circle per seat: people first, then other taken seats, then the free ones.
  const total = plan.maxParticipants ?? 0;
  const seats = total > 0 && total <= MAX_SEATS
    ? Array.from({ length: Math.max(0, total - avatars.length) }, (_, i) => i < total - (left ?? 0) - avatars.length)
    : [];

  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.85} accessible={false}>
      <View style={[styles.tile, { backgroundColor: meta.color }]}>
        <Text style={[styles.time, { color: meta.ink }]} numberOfLines={1} adjustsFontSizeToFit>{formatPlanTime(plan.startTime)}</Text>
        <MaterialCommunityIcons name={meta.icon} size={68} color={meta.ink} style={styles.icon} />
      </View>

      <View
        style={styles.body}
        {...cardSummary([plan.title, meta.label, formatPlanTime(plan.startTime), plan.locationName, spotsText].filter(Boolean).join(', '), onPress)}>
        <Text style={styles.title} numberOfLines={3}>{plan.title}</Text>
        {!!plan.locationName && <Text style={styles.place} numberOfLines={1}>{plan.locationName}</Text>}
        <View style={styles.seats}>
          {avatars.map(p => (
            p.user?.avatarUrl ? (
              <Image key={p.id} source={{ uri: p.user.avatarUrl }} style={styles.seat} />
            ) : (
              <View key={p.id} style={[styles.seat, { backgroundColor: meta.color }]}>
                <Text style={[styles.initial, { color: meta.ink }]} allowFontScaling={false}>{p.user?.name?.charAt(0).toUpperCase() ?? '?'}</Text>
              </View>
            )
          ))}
          {seats.map((taken, i) => (
            <View key={i} style={[styles.seat, taken ? { backgroundColor: meta.color } : styles.free]} />
          ))}
        </View>
        <Text style={[styles.spots, left === 0 && styles.spotsFull]}>{spotsText}</Text>
      </View>

      <TouchableOpacity
        style={[styles.action, actionable ? styles.actionPrimary : styles.actionQuiet, kind === 'in' && styles.actionIn, kind === 'review' && styles.actionReview]}
        onPress={() => {
          if (actionable) {
            thud();
            onJoin();
          } else {
            onPress();
          }
        }}
        disabled={joining}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        accessibilityRole="button"
        accessibilityLabel={`${actionLabel}: ${plan.title}`}
        activeOpacity={0.8}>
        {joining ? (
          <ActivityIndicator size="small" color={valley.tinta} />
        ) : (
          <>
            {kind === 'in' && <MaterialCommunityIcons name="check" size={16} color={valley.selva} />}
            {kind === 'requested' && <MaterialCommunityIcons name="clock-outline" size={16} color="#A3320F" />}
            {kind === 'review' && <MaterialCommunityIcons name="account-clock-outline" size={16} color="#A3320F" />}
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
    backgroundColor: colors.white,
    borderRadius: 6,
    borderBottomRightRadius: 34,
    marginBottom: 12,
    minHeight: 148,
    overflow: 'hidden',
  },
  tile: { width: 92, padding: 12, overflow: 'hidden' },
  time: { fontSize: 23, fontWeight: '800', letterSpacing: -0.6 },
  // Bigger than its corner on purpose: it is a shape more than an icon.
  icon: { position: 'absolute', right: -12, bottom: -8 },
  body: { flex: 1, minWidth: 0, paddingLeft: 14, paddingRight: 12, paddingTop: 12, paddingBottom: 58 },
  title: { fontSize: 20, lineHeight: 21, fontWeight: '800', color: valley.tinta },
  place: { fontSize: 14, color: '#4C5A53', marginTop: 2 },
  seats: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 8 },
  seat: { width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  free: { borderWidth: 1.5, borderColor: '#A9B8B0' },
  initial: { fontSize: 10, fontWeight: '700' },
  spots: { fontSize: 13, fontWeight: '600', color: valley.selva, marginTop: 6 },
  spotsFull: { color: '#4C5A53' },
  action: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    minWidth: 96,
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderBottomRightRadius: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  actionPrimary: { backgroundColor: valley.maiz },
  actionQuiet: { backgroundColor: '#E9EFEC' },
  actionIn: { backgroundColor: '#DCEBE3' },
  actionReview: { backgroundColor: '#FFE3D6' },
  actionText: { fontSize: 15, fontWeight: '700', color: '#33413A' },
  actionTextPrimary: { color: valley.tinta },
  actionTextRequested: { color: '#A3320F' },
});
