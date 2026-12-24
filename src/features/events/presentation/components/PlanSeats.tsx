import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Text } from '../../../../components/ui/Text';
import { Plan, PlanParticipantStatus } from '../../domain/entities/plan.entity';
import { categoryMeta, spotsLeft } from '../utils/plan-format';

/** Beyond this many, the seats don't fit and the text is enough. */
const MAX_SEATS = 12;

interface Props {
  plan: Plan;
  size?: number;
  /** Photos shown before the plain seats. */
  people?: number;
}

/** One circle per seat: people first, then other taken seats, then the free ones. Say the number in text next to it. */
export const PlanSeats: React.FC<Props> = ({ plan, size = 18, people = 4 }) => {
  const meta = categoryMeta(plan.category);
  const left = spotsLeft(plan);
  // Pending requests are not in the plan yet, so they don't show as attendees.
  const avatars = (plan.participants ?? [])
    .filter(p => p.leftAt === null && p.status === PlanParticipantStatus.APPROVED && p.user)
    .slice(0, people);
  const total = plan.maxParticipants ?? 0;
  const seats = total > 0 && total <= MAX_SEATS
    ? Array.from({ length: Math.max(0, total - avatars.length) }, (_, i) => i < total - (left ?? 0) - avatars.length)
    : [];
  const shape = { width: size, height: size, borderRadius: size / 2 };

  return (
    <View style={styles.seats} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {avatars.map(p => (
        p.user?.avatarUrl ? (
          <Image key={p.id} source={{ uri: p.user.avatarUrl }} style={shape} />
        ) : (
          <View key={p.id} style={[styles.seat, shape, { backgroundColor: meta.color }]}>
            <Text style={[styles.initial, { fontSize: size * 0.55, color: meta.ink }]} allowFontScaling={false}>
              {p.user?.name?.charAt(0).toUpperCase() ?? '?'}
            </Text>
          </View>
        )
      ))}
      {seats.map((taken, i) => (
        <View key={i} style={[styles.seat, shape, taken ? { backgroundColor: meta.color } : styles.free]} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  seats: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  seat: { alignItems: 'center', justifyContent: 'center' },
  free: { borderWidth: 1.5, borderColor: '#A9B8B0' },
  initial: { fontWeight: '700' },
});
