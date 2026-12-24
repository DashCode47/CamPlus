import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors, valley } from '../../../../config/colors';
import { LoadError } from '../../../../components/LoadError';
import { globalStyles } from '../../../../config/globalStyles';
import { useConfessionStore } from '../store/confession.store';
import { CONFESSION_MAX_LENGTH, Confession, REPORT_REASONS, ReportReason } from '../../domain/entities/confession.entity';
import { ConfessionCard } from './ConfessionCard';
import { ConfessionBuilding, WindowFrame } from './ConfessionBuilding';
import { OpenWindow } from './OpenWindow';
import { BottomSheet } from './BottomSheet';
import { Text, TextInput } from '../../../../components/ui/Text';
import { showDialog } from '../../../../components/Dialog';

const RULES_SEEN_KEY = 'camplus:confession_rules_seen';

const RULES = [
  { icon: 'account-off-outline', text: 'Nada de nombres, apodos ni datos de otras personas.' },
  { icon: 'hand-back-left-outline', text: 'Sin insultos, acoso ni discriminación.' },
  { icon: 'flag-outline', text: 'Con 3 reportes, una confesión se oculta sola.' },
];

interface Props {
  /** Changes (e.g. Date.now()) each time the composer should open, like from the home card. */
  composeRequest?: number;
}

/**
 * The anonymous confessions feed: rules, composer, list and report flow.
 * Shown as the Confesiones view of the Comunidad tab; the tab's header holds the moderation button.
 */
export const ConfessionsFeed: React.FC<Props> = ({ composeRequest }) => {
  const insets = useSafeAreaInsets();
  const { confessions, isLoading, isLoadingMore, error, fetchFeed, loadMore, post, toggleLike, report, remove } =
    useConfessionStore();

  const [composeOpen, setComposeOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);
  const [menuFor, setMenuFor] = useState<Confession | null>(null);
  const [reportFor, setReportFor] = useState<Confession | null>(null);
  const [showRules, setShowRules] = useState(false);
  const [opened, setOpened] = useState<{ id: string; from: WindowFrame } | null>(null);
  const closeWindow = useCallback(() => setOpened(null), []);
  // Looked up each time, so a like shows at once and a deleted one closes.
  const openedConfession = opened ? confessions.find(c => c.id === opened.id) : undefined;

  useEffect(() => {
    fetchFeed();
    AsyncStorage.getItem(RULES_SEEN_KEY).then(seen => setShowRules(seen !== 'true')).catch(() => {});
  }, [fetchFeed]);

  // "Confesar" on the home card opens the composer.
  useEffect(() => {
    if (composeRequest) {
      setPostError(null);
      setComposeOpen(true);
    }
  }, [composeRequest]);

  const dismissRules = () => {
    setShowRules(false);
    AsyncStorage.setItem(RULES_SEEN_KEY, 'true').catch(() => {});
  };

  const openCompose = () => {
    setPostError(null);
    setComposeOpen(true);
  };

  const submit = async () => {
    setPosting(true);
    setPostError(null);
    const problem = await post(draft);
    setPosting(false);
    if (problem) {
      setPostError(problem);
      return;
    }
    setDraft('');
    setComposeOpen(false);
  };

  const onLike = async (id: string) => {
    const problem = await toggleLike(id);
    if (problem) {showDialog('No se pudo', problem);}
  };

  const confirmDelete = (confession: Confession) => {
    setMenuFor(null);
    showDialog('¿Borrar tu confesión?', 'Se elimina para todos y no se puede recuperar.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: async () => {
          const problem = await remove(confession.id);
          if (problem) {showDialog('No se pudo borrar', problem);}
        },
      },
    ]);
  };

  const sendReport = async (reason: ReportReason) => {
    if (!reportFor) {return;}
    const target = reportFor;
    setReportFor(null);
    const problem = await report(target.id, reason);
    if (problem) {
      showDialog('No se pudo reportar', problem);
    } else {
      showDialog('Gracias por reportar', 'Ya no la verás. Si más personas la reportan, se oculta para todos.');
    }
  };

  const remaining = CONFESSION_MAX_LENGTH - draft.length;

  const header = (
    <>
      {showRules ? (
        <View style={styles.rules}>
          <View style={styles.rulesHeader}>
            <Text style={styles.rulesTitle}>Anónimo, pero con respeto</Text>
            <TouchableOpacity onPress={dismissRules} hitSlop={10} accessibilityRole="button" accessibilityLabel="Cerrar">
              <MaterialCommunityIcons name="close" size={20} color={colors.white} />
            </TouchableOpacity>
          </View>
          {RULES.map(rule => (
            <View key={rule.text} style={styles.ruleRow}>
              <MaterialCommunityIcons name={rule.icon} size={18} color={valley.maiz} />
              <Text style={styles.ruleText}>{rule.text}</Text>
            </View>
          ))}
          <TouchableOpacity style={styles.rulesButton} onPress={dismissRules} accessibilityRole="button">
            <Text style={styles.rulesButtonText}>Entendido</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {confessions.length > 0 ? (
        <>
          <ConfessionBuilding confessions={confessions} onOpen={(c, from) => setOpened({ id: c.id, from })} />
          <Text style={styles.lead}>Cada ventana es una confesión. Las que más gustan brillan más.</Text>
        </>
      ) : null}
    </>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={confessions}
        keyExtractor={item => item.id}
        ListHeaderComponent={header}
        renderItem={({ item }) => (
          <ConfessionCard confession={item} onLike={() => onLike(item.id)} onMenu={() => setMenuFor(item)} />
        )}
        ListEmptyComponent={
          isLoading ? (
            <ActivityIndicator color={valley.maiz} style={styles.loader} />
          ) : error ? (
            <LoadError what="las confesiones" onRetry={fetchFeed} style={styles.error} />
          ) : (
            <View>
              <ConfessionBuilding confessions={[]} onOpen={() => {}} />
              <Text style={styles.emptyTitle}>Enciende la primera ventana</Text>
              <Text style={styles.emptyText}>Cuenta algo. Nadie sabrá que fuiste tú.</Text>
            </View>
          )
        }
        ListFooterComponent={isLoadingMore ? <ActivityIndicator color={valley.maiz} style={styles.loader} /> : null}
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        contentContainerStyle={[styles.list, { paddingBottom: globalStyles.getBottomSafeArea(insets) + 150 }]}
        refreshControl={
          <RefreshControl refreshing={isLoading && confessions.length > 0} onRefresh={fetchFeed} tintColor={valley.maiz} />
        }
      />

      <TouchableOpacity
        style={[styles.fab, { bottom: globalStyles.getBottomSafeArea(insets) - 22 }]}
        onPress={openCompose}
        accessibilityRole="button"
        accessibilityLabel="Confesar"
        activeOpacity={0.85}>
        <MaterialCommunityIcons name="feather" size={22} color={valley.noche} />
        <Text style={styles.fabText}>Confesar</Text>
      </TouchableOpacity>

      {opened && openedConfession ? (
        <OpenWindow from={opened.from} onClose={closeWindow}>
          <ConfessionCard
            confession={openedConfession}
            onLike={() => onLike(openedConfession.id)}
            onMenu={() => {
              setOpened(null);
              setMenuFor(openedConfession);
            }}
          />
        </OpenWindow>
      ) : null}

      {/* Escribir */}
      <BottomSheet visible={composeOpen} onClose={() => setComposeOpen(false)}>
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>Nueva confesión</Text>
          <View style={styles.anonPill}>
            <MaterialCommunityIcons name="incognito" size={16} color={valley.noche} />
            <Text style={styles.anonPillText}>Anónima</Text>
          </View>
        </View>
        <TextInput
          style={styles.input}
          value={draft}
          onChangeText={text => {
            setDraft(text);
            if (postError) {setPostError(null);}
          }}
          placeholder="Cuéntalo sin nombres ni datos de otras personas…"
          placeholderTextColor="#66707A"
          multiline
          maxLength={CONFESSION_MAX_LENGTH}
          autoFocus
          textAlignVertical="top"
        />
        <View style={styles.sheetMeta}>
          {postError ? (
            <Text style={styles.postError}>{postError}</Text>
          ) : (
            <Text style={styles.hint}>Máximo 5 por día.</Text>
          )}
          <Text style={[styles.counter, remaining < 40 && styles.counterLow]}>{remaining}</Text>
        </View>
        <TouchableOpacity
          style={[styles.publish, (draft.trim().length < 3 || posting) && styles.publishDisabled]}
          disabled={draft.trim().length < 3 || posting}
          onPress={submit}>
          {posting ? <ActivityIndicator color={valley.noche} /> : <Text style={styles.publishText}>Publicar</Text>}
        </TouchableOpacity>
      </BottomSheet>

      {/* Opciones de una confesión */}
      <BottomSheet visible={!!menuFor} onClose={() => setMenuFor(null)}>
        {menuFor?.isMine ? (
          <TouchableOpacity style={styles.option} onPress={() => menuFor && confirmDelete(menuFor)}>
            <MaterialCommunityIcons name="trash-can-outline" size={22} color={colors.error} />
            <Text style={[styles.optionText, styles.optionDanger]}>Borrar mi confesión</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.option}
            onPress={() => {
              setReportFor(menuFor);
              setMenuFor(null);
            }}>
            <MaterialCommunityIcons name="flag-outline" size={22} color={colors.error} />
            <Text style={[styles.optionText, styles.optionDanger]}>Reportar</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.option} onPress={() => setMenuFor(null)} accessibilityRole="button" accessibilityLabel="Cerrar">
          <MaterialCommunityIcons name="close" size={22} color="#5F6461" />
          <Text style={styles.optionText}>Cancelar</Text>
        </TouchableOpacity>
      </BottomSheet>

      {/* Motivo del reporte */}
      <BottomSheet visible={!!reportFor} onClose={() => setReportFor(null)}>
        <Text style={styles.sheetTitle}>¿Por qué la reportas?</Text>
        <Text style={styles.sheetSubtitle}>Tu reporte también es anónimo.</Text>
        {REPORT_REASONS.map(reason => (
          <TouchableOpacity key={reason.value} style={styles.option} onPress={() => sendReport(reason.value)}>
            <Text style={styles.optionText}>{reason.label}</Text>
            <MaterialCommunityIcons name="chevron-right" size={20} color="#B5BBB7" />
          </TouchableOpacity>
        ))}
      </BottomSheet>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: valley.noche },
  list: { paddingHorizontal: 20, paddingTop: 4 },
  loader: { marginTop: 32 },
  error: { backgroundColor: valley.papel, borderRadius: 4 },

  rules: { backgroundColor: '#2A2660', borderRadius: 4, borderTopRightRadius: 34, padding: 18, marginBottom: 20 },
  rulesHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  rulesTitle: { flex: 1, fontSize: 21, fontWeight: '800', color: colors.white },
  ruleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  ruleText: { flex: 1, fontSize: 14, lineHeight: 19, color: '#E4E2F7' },
  rulesButton: { marginTop: 16, alignSelf: 'flex-start', backgroundColor: valley.maiz, borderRadius: 4, borderTopRightRadius: 20, paddingHorizontal: 20, minHeight: 42, justifyContent: 'center' },
  rulesButtonText: { fontSize: 15, fontWeight: '700', color: valley.noche },

  lead: { fontSize: 15, lineHeight: 21, color: '#CFCDEB', marginTop: 16, marginBottom: 24 },
  emptyTitle: { fontSize: 30, lineHeight: 31, fontWeight: '800', color: colors.white, marginTop: 24 },
  emptyText: { fontSize: 16, color: '#CFCDEB', marginTop: 8 },

  fab: {
    position: 'absolute',
    right: 20,
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 22,
    borderRadius: 6,
    borderTopRightRadius: 27,
    // White, so it stands out over the lit windows.
    backgroundColor: colors.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 6,
  },
  fabText: { fontSize: 17, fontWeight: '700', color: valley.noche },

  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sheetTitle: { fontSize: 26, fontWeight: '800', color: valley.noche, letterSpacing: -0.3 },
  sheetSubtitle: { fontSize: 13, color: '#6B6F6C', marginTop: 4, marginBottom: 8 },
  anonPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#E8E6F8', borderRadius: 4, paddingHorizontal: 10, paddingVertical: 4 },
  anonPillText: { fontSize: 13, fontWeight: '700', color: valley.noche },
  input: {
    minHeight: 130,
    maxHeight: 220,
    borderRadius: 4,
    backgroundColor: '#FFF1C2',
    padding: 14,
    fontSize: 18,
    lineHeight: 25,
    color: valley.noche,
  },
  sheetMeta: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginTop: 8, minHeight: 20 },
  hint: { fontSize: 12, color: colors.textMuted },
  postError: { flex: 1, fontSize: 13, fontWeight: '600', color: colors.error },
  counter: { fontSize: 12, color: colors.textMuted },
  counterLow: { color: colors.error },
  publish: { marginTop: 14, backgroundColor: valley.maiz, borderRadius: 6, borderTopRightRadius: 26, paddingVertical: 15, alignItems: 'center' },
  publishDisabled: { opacity: 0.45 },
  publishText: { fontSize: 17, fontWeight: '700', color: valley.noche },

  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E6EAE8',
  },
  optionText: { flex: 1, fontSize: 16, color: colors.primaryDark },
  optionDanger: { color: colors.error, fontWeight: '600' },
});
