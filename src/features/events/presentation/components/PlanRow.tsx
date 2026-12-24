import React from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors, valley } from '../../../../config/colors';
import { Plan } from '../../domain/entities/plan.entity';
import { categoryMeta, formatPlanTime, pendingRequests, requestsLabel, spotsLabel, spotsLeft } from '../utils/plan-format';
import { Text } from '../../../../components/ui/Text';
import { thud } from '../../../../core/utils/haptics';
import { PlanSeats } from './PlanSeats';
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
 * One plan in the feed: what, when, where and which seats are taken, with
 * the join action on the row itself so joining is a single tap.
 */
export const PlanRow: React.FC<PlanRowProps> = ({ plan, joining, onPress, onJoin }) => {
  const meta = categoryMeta(plan.category);
  const kind = actionFor(plan);
  const left = spotsLeft(plan);
  const actionable = kind === 'join' || kind === 'request';
  const actionLabel = kind === 'review' ? requestsLabel(pendingRequests(plan)) : ACTION_LABEL[kind];

  const spotsText = spotsLabel(plan);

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
          <PlanSeats plan={plan} />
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
  seats: { marginTop: 8 },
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
