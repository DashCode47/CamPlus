import React from 'react';
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Button } from '../../../../components/ui/Button';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { cardSummary } from '../../../../core/utils/a11y';
import { Plan } from '../../domain/entities/plan.entity';
import { closedLabel, dayHeading, formatPlanTime, pendingRequests, requestsLabel, spotsLabel } from '../utils/plan-format';
import { PlanHero } from './PlanHero';
import { PlanSeats } from './PlanSeats';

interface Props {
  plan: Plan;
  busy: boolean;
  onOpen: () => void;
  onParticipants: () => void;
  onEdit: () => void;
  onCancel: () => void;
  onDelete: () => void;
  onLeave: () => void;
}

const IconButton: React.FC<{ icon: string; label: string; danger?: boolean; onPress: () => void }> = ({ icon, label, danger, onPress }) => (
  <TouchableOpacity style={styles.icon} onPress={onPress} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={label}>
    <MaterialCommunityIcons name={icon} size={24} color={danger ? '#B42318' : valley.selva} />
  </TouchableOpacity>
);

/** One of my plans, with what I can do about it. The ones that are over lose their color. */
export const MyPlanCard: React.FC<Props> = ({ plan, busy, onOpen, onParticipants, onEdit, onCancel, onDelete, onLeave }) => {
  const closed = closedLabel(plan);
  const pending = pendingRequests(plan);
  const when = `${dayHeading(plan.date)}, ${formatPlanTime(plan.startTime)}`;
  const year = plan.date.slice(0, 4);
  const pastWhen = Number(year) === new Date().getFullYear() ? when : `${when}, ${year}`;
  const summary = cardSummary([plan.title, pastWhen, plan.locationName, closed ?? spotsLabel(plan)].filter(Boolean).join(', '), onOpen);

  if (closed) {
    return (
      <View style={styles.past}>
        <TouchableOpacity style={styles.flex} onPress={onOpen} activeOpacity={0.8} {...summary}>
          <Text style={styles.pastTitle}>{plan.title}</Text>
          <Text style={styles.muted}>{pastWhen}</Text>
          <Text style={[styles.muted, closed === 'Cancelado' && styles.cancelled]}>{closed}</Text>
        </TouchableOpacity>
        {plan.isCreator ? (
          busy ? <ActivityIndicator color={valley.selva} /> : <IconButton icon="trash-can-outline" label={`Eliminar plan ${plan.title}`} danger onPress={onDelete} />
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <TouchableOpacity onPress={onOpen} activeOpacity={0.88} {...summary}>
        <PlanHero size="small" category={plan.category} when={when} title={plan.title} place={plan.locationName} />
        <View style={styles.seats}>
          <PlanSeats plan={plan} size={26} people={6} />
          <Text style={styles.spots}>{spotsLabel(plan)}</Text>
        </View>
      </TouchableOpacity>
      <View style={styles.actions}>
        {busy ? (
          <ActivityIndicator style={styles.busy} color={valley.selva} />
        ) : plan.isCreator ? (
          <>
            <Button
              style={styles.main}
              label={pending > 0 ? requestsLabel(pending) : 'Participantes'}
              variant={pending > 0 ? 'primary' : 'secondary'}
              onPress={onParticipants}
            />
            <IconButton icon="pencil-outline" label="Editar plan" onPress={onEdit} />
            <IconButton icon="calendar-remove-outline" label="Cancelar plan" danger onPress={onCancel} />
            <IconButton icon="trash-can-outline" label="Eliminar plan" danger onPress={onDelete} />
          </>
        ) : (
          <TouchableOpacity style={styles.leave} onPress={onLeave} accessibilityRole="button">
            <Text style={styles.leaveText}>{plan.isRequested ? 'Retirar solicitud' : 'Salir del plan'}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { borderRadius: 4, borderBottomRightRadius: 34, overflow: 'hidden', backgroundColor: '#FFFFFF' },
  seats: { padding: 16, paddingBottom: 12, gap: 8 },
  spots: { fontSize: 15, fontWeight: '600', color: valley.selva },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 16, paddingBottom: 14 },
  main: { flex: 1, marginRight: 4, paddingHorizontal: 8 },
  busy: { flex: 1, minHeight: 52 },
  icon: { width: 46, height: 48, alignItems: 'center', justifyContent: 'center' },
  leave: { minHeight: 46, justifyContent: 'center' },
  leaveText: { fontSize: 16, fontWeight: '700', color: '#B42318' },
  past: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 16, paddingRight: 8, borderRadius: 4, backgroundColor: '#FFFFFF' },
  pastTitle: { fontSize: 20, lineHeight: 23, fontWeight: '800', color: '#33413A' },
  muted: { fontSize: 15, lineHeight: 21, color: '#4C5A53' },
  cancelled: { fontWeight: '700', color: '#B42318' },
});
