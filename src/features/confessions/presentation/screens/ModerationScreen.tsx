import React, { useCallback, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../../../config/colors';
import { useModerationStore } from '../store/moderation.store';
import {
  ModerationAction,
  ModerationStatus,
  REASON_SHORT,
  ReportReason,
  ReportedConfession,
} from '../../domain/entities/confession.entity';
import { timeAgo } from '../../utils/time-ago';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { Text } from '../../../../components/ui/Text';

const TABS: Array<{ value: ModerationStatus; label: string }> = [
  { value: 'PENDING', label: 'Por revisar' },
  { value: 'REVIEWED', label: 'Revisadas' },
];

export const ModerationScreen: React.FC = () => {
  const navigation = useNavigation();
  const { items, status, isLoading, error, pendingCount, fetchQueue, moderate } = useModerationStore();
  const [busyId, setBusyId] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      fetchQueue();
    }, [fetchQueue]),
  );

  const act = async (item: ReportedConfession, action: ModerationAction) => {
    setBusyId(item.id);
    const problem = await moderate(item.id, action);
    setBusyId(null);
    if (problem) {Alert.alert('No se pudo', problem);}
  };

  const confirmRemove = (item: ReportedConfession) => {
    Alert.alert(
      '¿Eliminar esta confesión?',
      'Deja de verse para todos. Si su autor acumula 3 eliminadas en 30 días, no podrá publicar por 7 días.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: () => act(item, 'REMOVE') },
      ],
    );
  };

  const renderItem = ({ item }: { item: ReportedConfession }) => {
    const reasons = Object.entries(item.reasons) as Array<[ReportReason, number]>;
    const busy = busyId === item.id;
    const reviewed = item.reviewAction !== null;

    return (
      <View style={[styles.card, item.hidden && !reviewed && styles.cardHidden]}>
        <View style={styles.cardHeader}>
          {reviewed ? (
            <View style={[styles.pill, item.reviewAction === 'REMOVE' ? styles.pillRed : styles.pillGreen]}>
              <Text style={[styles.pillText, item.reviewAction === 'REMOVE' ? styles.pillTextRed : styles.pillTextGreen]}>
                {item.reviewAction === 'REMOVE' ? 'Eliminada' : 'Mantenida'}
              </Text>
            </View>
          ) : item.hidden ? (
            <View style={[styles.pill, styles.pillRed]}>
              <MaterialCommunityIcons name="eye-off-outline" size={13} color={colors.error} />
              <Text style={[styles.pillText, styles.pillTextRed]}>Oculta sola</Text>
            </View>
          ) : (
            <View style={[styles.pill, styles.pillAmber]}>
              <MaterialCommunityIcons name="eye-outline" size={13} color="#A86B00" />
              <Text style={[styles.pillText, styles.pillTextAmber]}>Todavía visible</Text>
            </View>
          )}
          <Text style={styles.meta}>
            {reviewed && item.reviewedAt
              ? `Revisada ${timeAgo(item.reviewedAt)}`
              : `Publicada ${timeAgo(item.createdAt)}`}
          </Text>
        </View>

        <Text style={styles.content}>{item.content}</Text>

        {reasons.length ? (
          <View style={styles.reasons}>
            <MaterialCommunityIcons name="flag-outline" size={15} color={colors.textMuted} />
            {reasons.map(([reason, count]) => (
              <View key={reason} style={styles.reasonChip}>
                <Text style={styles.reasonText}>
                  {REASON_SHORT[reason] ?? reason}
                  {count > 1 ? ` ×${count}` : ''}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {!reviewed ? (
          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.button, styles.keep]}
              disabled={busy}
              onPress={() => act(item, 'KEEP')} accessibilityRole="button" accessibilityLabel="Aprobar">
              <MaterialCommunityIcons name="check" size={18} color={colors.primary} />
              <Text style={styles.keepText}>Mantener</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.remove]}
              disabled={busy}
              onPress={() => confirmRemove(item)}>
              {busy ? (
                <ActivityIndicator color={colors.white} size="small" />
              ) : (
                <>
                  <MaterialCommunityIcons name="trash-can-outline" size={18} color={colors.white} />
                  <Text style={styles.removeText}>Eliminar</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Moderación" caption="Ves qué se reportó, nunca quién lo escribió" onBack={() => navigation.goBack()} />

      <View style={styles.tabs}>
        {TABS.map(tab => {
          const active = status === tab.value;
          return (
            <TouchableOpacity
              key={tab.value}
              style={[styles.tab, active && styles.tabActive]}
              onPress={() => fetchQueue(tab.value)}>
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{tab.label}</Text>
              {tab.value === 'PENDING' && pendingCount > 0 ? (
                <View style={[styles.badge, active && styles.badgeActive]}>
                  <Text style={[styles.badgeText, active && styles.badgeTextActive]}>{pendingCount}</Text>
                </View>
              ) : null}
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        data={items}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={isLoading && items.length > 0} onRefresh={() => fetchQueue()} tintColor={colors.primary} />
        }
        ListEmptyComponent={
          isLoading ? (
            <ActivityIndicator color={colors.primary} style={styles.loader} />
          ) : error ? (
            <Text style={styles.errorText}>{error}</Text>
          ) : (
            <View style={styles.empty}>
              <MaterialCommunityIcons name="shield-check-outline" size={44} color={`${colors.primary}66`} />
              <Text style={styles.emptyTitle}>
                {status === 'PENDING' ? 'Nada por revisar' : 'Todavía no revisas nada'}
              </Text>
              <Text style={styles.emptyText}>
                {status === 'PENDING' ? 'Cuando alguien reporte una confesión, aparece aquí.' : 'Lo que mantengas o elimines queda aquí.'}
              </Text>
            </View>
          )
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7F6' },

  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, marginBottom: 12 },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.white,
  },
  tabActive: { backgroundColor: colors.primary },
  tabText: { fontSize: 14, fontWeight: '600', color: colors.primaryDark },
  tabTextActive: { color: colors.white },
  badge: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, backgroundColor: colors.error, alignItems: 'center', justifyContent: 'center' },
  badgeActive: { backgroundColor: colors.white },
  badgeText: { fontSize: 11, fontWeight: '800', color: colors.white },
  badgeTextActive: { color: colors.primary },

  list: { paddingHorizontal: 20, paddingBottom: 140 },
  loader: { marginTop: 32 },
  errorText: { color: colors.error, marginTop: 24, textAlign: 'center' },

  card: { backgroundColor: colors.white, borderRadius: 20, padding: 16, marginBottom: 12 },
  cardHidden: { borderWidth: 1.5, borderColor: `${colors.error}40` },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  pillRed: { backgroundColor: `${colors.error}14` },
  pillAmber: { backgroundColor: '#F7B63426' },
  pillGreen: { backgroundColor: `${colors.primary}14` },
  pillText: { fontSize: 12, fontWeight: '700' },
  pillTextRed: { color: colors.error },
  pillTextAmber: { color: '#8F5B00' },
  pillTextGreen: { color: colors.primary },
  meta: { fontSize: 12, color: colors.textMuted },
  content: { fontSize: 16, lineHeight: 23, color: colors.primaryDark },
  reasons: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 12 },
  reasonChip: { backgroundColor: '#F1F3F2', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  reasonText: { fontSize: 12, fontWeight: '600', color: '#4F5451' },

  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  button: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 14, paddingVertical: 12 },
  keep: { backgroundColor: `${colors.primary}14` },
  keepText: { fontSize: 15, fontWeight: '700', color: colors.primary },
  remove: { backgroundColor: colors.error },
  removeText: { fontSize: 15, fontWeight: '700', color: colors.white },

  empty: { alignItems: 'center', paddingVertical: 48, gap: 6 },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: colors.primaryDark, marginTop: 6 },
  emptyText: { fontSize: 14, color: '#6B6F6C', textAlign: 'center', paddingHorizontal: 24 },
});
