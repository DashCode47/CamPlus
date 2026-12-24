import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StatusBar, StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { LoadError } from '../../../../components/LoadError';
import { ConfirmationModal } from '../../../../components/modals/ConfirmationModal';
import { ErrorModal } from '../../../../components/modals/ErrorModal';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { SegmentedControl } from '../../../../components/SegmentedControl';
import { Button } from '../../../../components/ui/Button';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { globalStyles } from '../../../../config/globalStyles';
import { ModerationAction, REASON_SHORT, ReportedConfession, ReportReason } from '../../domain/entities/confession.entity';
import { timeAgo } from '../../utils/time-ago';
import { lampFor } from '../../utils/window-light';
import { useModerationStore } from '../store/moderation.store';

/** Reported confessions as windows: lit while everyone can see them, dark once hidden. */
export const ModerationScreen: React.FC = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { items, status, isLoading, error, pendingCount, fetchQueue, moderate } = useModerationStore();
  const [busy, setBusy] = useState<{ id: string; action: ModerationAction } | null>(null);
  const [removing, setRemoving] = useState<ReportedConfession | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      fetchQueue();
    }, [fetchQueue]),
  );

  const act = async (item: ReportedConfession, action: ModerationAction) => {
    setBusy({ id: item.id, action });
    const failed = await moderate(item.id, action);
    setBusy(null);
    if (failed) {setProblem('No se guardó tu decisión. Revisa tu conexión e intenta de nuevo.');}
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={valley.noche} />
      <ScreenHeader dark title="Moderación" caption="Ves qué se reportó, nunca quién lo escribió" onBack={() => navigation.goBack()} />
      <SegmentedControl
        dark
        style={styles.tabs}
        value={status}
        onChange={fetchQueue}
        segments={[
          { key: 'PENDING', label: 'Por revisar', count: pendingCount || undefined },
          { key: 'REVIEWED', label: 'Revisadas' },
        ]}
      />

      <FlatList
        data={error ? [] : items}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <ReportedWindow
            item={item}
            busy={busy?.id === item.id ? busy.action : null}
            locked={!!busy}
            onKeep={() => act(item, 'KEEP')}
            onRemove={() => setRemoving(item)}
          />
        )}
        contentContainerStyle={[styles.list, { paddingBottom: globalStyles.getBottomSafeArea(insets) + 16 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isLoading && items.length > 0} onRefresh={() => fetchQueue()} tintColor="#FFFFFF" />
        }
        ListEmptyComponent={
          isLoading ? (
            <ActivityIndicator color={valley.maiz} style={styles.loader} />
          ) : error ? (
            <LoadError what="los reportes" onRetry={() => fetchQueue()} style={styles.paper} />
          ) : (
            <EmptyState
              style={styles.paper}
              icon="shield-check-outline"
              title={status === 'PENDING' ? 'Nada por revisar' : 'Todavía no revisas nada'}
              text={status === 'PENDING' ? 'Cuando alguien reporte una confesión, aparece aquí.' : 'Lo que mantengas o elimines queda aquí.'}
            />
          )
        }
      />

      <ConfirmationModal
        visible={!!removing}
        type="danger"
        title="¿Eliminar esta confesión?"
        message="Deja de verse para todos. Si su autor acumula 3 eliminadas en 30 días, no podrá publicar por 7 días."
        confirmText="Eliminar"
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          const item = removing;
          setRemoving(null);
          if (item) {act(item, 'REMOVE');}
        }}
      />
      <ErrorModal visible={!!problem} message={problem ?? ''} onClose={() => setProblem(null)} />
    </View>
  );
};

interface WindowProps {
  item: ReportedConfession;
  busy: ModerationAction | null;
  /** One decision at a time. */
  locked: boolean;
  onKeep: () => void;
  onRemove: () => void;
}

const ReportedWindow: React.FC<WindowProps> = ({ item, busy, locked, onKeep, onRemove }) => {
  const reviewed = item.reviewAction !== null;
  const dark = reviewed ? item.reviewAction === 'REMOVE' : item.hidden;
  const ink = dark ? '#FFFFFF' : valley.noche;
  const state = reviewed ? (dark ? 'Eliminada' : 'Mantenida') : dark ? 'Se ocultó sola' : 'Todavía visible';
  const reasons = Object.entries(item.reasons) as [ReportReason, number][];
  return (
    <View style={[styles.window, { backgroundColor: dark ? '#2A2660' : lampFor(item.id) }]}>
      <View style={styles.top}>
        <MaterialCommunityIcons name={dark ? 'eye-off-outline' : 'eye-outline'} size={20} color={ink} />
        <Text style={[styles.state, { color: ink }]}>{state}</Text>
        <Text style={[styles.time, { color: ink }]}>
          {reviewed && item.reviewedAt ? `Revisada ${timeAgo(item.reviewedAt)}` : `Publicada ${timeAgo(item.createdAt)}`}
        </Text>
      </View>

      <Text style={[styles.text, { color: ink }]}>{item.content}</Text>

      {reasons.length ? (
        <View style={styles.reasons}>
          {reasons.map(([reason, count]) => (
            <View key={reason} style={styles.reason}>
              <MaterialCommunityIcons name="flag" size={15} color="#B42318" />
              <Text style={styles.reasonText}>{REASON_SHORT[reason] ?? reason}{count > 1 ? ` ×${count}` : ''}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {reviewed ? null : (
        <View style={styles.actions}>
          <Button label="Mantener" icon="check" variant="secondary" onPress={onKeep} loading={busy === 'KEEP'} disabled={locked} style={styles.action} />
          <Button label="Eliminar" icon="trash-can-outline" variant="danger" onPress={onRemove} loading={busy === 'REMOVE'} disabled={locked} style={styles.action} />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: valley.noche },
  tabs: { marginHorizontal: 20, marginBottom: 16 },
  list: { paddingHorizontal: 20 },
  loader: { marginTop: 40 },
  paper: { backgroundColor: valley.papel, borderRadius: 4, borderTopRightRadius: 48 },
  window: { borderRadius: 4, borderTopRightRadius: 36, padding: 18, marginBottom: 16 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 12 },
  state: { fontSize: 15, fontWeight: '700' },
  time: { flex: 1, textAlign: 'right', fontSize: 13, fontWeight: '500' },
  text: { fontSize: 18, lineHeight: 25, fontWeight: '500', marginTop: 12 },
  reasons: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 14 },
  reason: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 3, backgroundColor: '#FFFFFF' },
  reasonText: { fontSize: 14, fontWeight: '600', color: valley.tinta },
  actions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  action: { flex: 1, paddingHorizontal: 10 },
});
