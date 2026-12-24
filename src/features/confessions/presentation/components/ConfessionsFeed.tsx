import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../../../config/colors';
import { LoadError } from '../../../../components/LoadError';
import { globalStyles } from '../../../../config/globalStyles';
import { useConfessionStore } from '../store/confession.store';
import { CONFESSION_MAX_LENGTH, Confession, REPORT_REASONS, ReportReason } from '../../domain/entities/confession.entity';
import { ConfessionCard } from './ConfessionCard';
import { BottomSheet } from './BottomSheet';
import { Text, TextInput } from '../../../../components/ui/Text';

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
    if (problem) {Alert.alert('No se pudo', problem);}
  };

  const confirmDelete = (confession: Confession) => {
    setMenuFor(null);
    Alert.alert('¿Borrar tu confesión?', 'Se elimina para todos y no se puede recuperar.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: async () => {
          const problem = await remove(confession.id);
          if (problem) {Alert.alert('No se pudo borrar', problem);}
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
      Alert.alert('No se pudo reportar', problem);
    } else {
      Alert.alert('Gracias por reportar', 'Ya no la verás. Si más personas la reportan, se oculta para todos.');
    }
  };

  const remaining = CONFESSION_MAX_LENGTH - draft.length;

  const header = (
    <>
      {showRules ? (
        <View style={styles.rules}>
          <View style={styles.rulesHeader}>
            <MaterialCommunityIcons name="shield-check-outline" size={20} color={colors.primary} />
            <Text style={styles.rulesTitle}>Anónimo, pero con respeto</Text>
            <TouchableOpacity onPress={dismissRules} hitSlop={10} accessibilityRole="button" accessibilityLabel="Cerrar">
              <MaterialCommunityIcons name="close" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
          {RULES.map(rule => (
            <View key={rule.text} style={styles.ruleRow}>
              <MaterialCommunityIcons name={rule.icon} size={16} color="#5F6461" />
              <Text style={styles.ruleText}>{rule.text}</Text>
            </View>
          ))}
          <TouchableOpacity style={styles.rulesButton} onPress={dismissRules}>
            <Text style={styles.rulesButtonText}>Entendido</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <TouchableOpacity style={styles.composeBar} onPress={openCompose} activeOpacity={0.85}>
        <View style={styles.composeAvatar}>
          <MaterialCommunityIcons name="incognito" size={18} color={colors.primary} />
        </View>
        <Text style={styles.composePlaceholder}>¿Qué quieres confesar?</Text>
        <MaterialCommunityIcons name="send" size={18} color={colors.primary} />
      </TouchableOpacity>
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
            <ActivityIndicator color={colors.primary} style={styles.loader} />
          ) : error ? (
            <LoadError what="las confesiones" onRetry={fetchFeed} />
          ) : (
            <View style={styles.empty}>
              <MaterialCommunityIcons name="incognito" size={44} color={`${colors.primary}66`} />
              <Text style={styles.emptyTitle}>Todavía no hay confesiones</Text>
              <Text style={styles.emptyText}>Sé el primero. Nadie sabrá que fuiste tú.</Text>
            </View>
          )
        }
        ListFooterComponent={isLoadingMore ? <ActivityIndicator color={colors.primary} style={styles.loader} /> : null}
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        contentContainerStyle={[styles.list, { paddingBottom: globalStyles.getBottomSafeArea(insets) + 90 }]}
        refreshControl={
          <RefreshControl refreshing={isLoading && confessions.length > 0} onRefresh={fetchFeed} tintColor={colors.primary} />
        }
      />

      <TouchableOpacity
        style={[styles.fab, { bottom: globalStyles.getBottomSafeArea(insets) + 8 }]}
        onPress={openCompose}
        accessibilityLabel="Nueva confesión">
        <MaterialCommunityIcons name="feather" size={26} color={colors.white} />
      </TouchableOpacity>

      {/* Escribir */}
      <BottomSheet visible={composeOpen} onClose={() => setComposeOpen(false)}>
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>Nueva confesión</Text>
          <View style={styles.anonPill}>
            <MaterialCommunityIcons name="incognito" size={14} color={colors.primary} />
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
          placeholderTextColor="#9AA19D"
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
          {posting ? <ActivityIndicator color={colors.white} /> : <Text style={styles.publishText}>Publicar</Text>}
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
  container: { flex: 1, backgroundColor: '#F5F7F6' },
  list: { paddingHorizontal: 20, paddingTop: 4 },
  loader: { marginTop: 32 },

  rules: { backgroundColor: colors.white, borderRadius: 20, padding: 16, marginBottom: 12, borderWidth: 1.5, borderColor: `${colors.primary}26` },
  rulesHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  rulesTitle: { flex: 1, fontSize: 15, fontWeight: '800', color: colors.primaryDark },
  ruleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  ruleText: { flex: 1, fontSize: 13, color: '#4F5451' },
  rulesButton: { marginTop: 12, alignSelf: 'flex-start', backgroundColor: `${colors.primary}14`, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  rulesButtonText: { fontSize: 13, fontWeight: '700', color: colors.primary },

  composeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 12,
    marginBottom: 14,
  },
  composeAvatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: `${colors.primary}14`, justifyContent: 'center', alignItems: 'center' },
  composePlaceholder: { flex: 1, fontSize: 15, color: colors.textMuted },

  empty: { alignItems: 'center', paddingVertical: 48, gap: 6 },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: colors.primaryDark, marginTop: 6 },
  emptyText: { fontSize: 14, color: '#6B6F6C' },

  fab: {
    position: 'absolute',
    right: 24,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },

  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sheetTitle: { fontSize: 20, fontWeight: '800', color: colors.primaryDark },
  sheetSubtitle: { fontSize: 13, color: '#6B6F6C', marginTop: 4, marginBottom: 8 },
  anonPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: `${colors.primary}14`, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  anonPillText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  input: {
    minHeight: 130,
    maxHeight: 220,
    borderRadius: 16,
    backgroundColor: '#F5F7F6',
    padding: 14,
    fontSize: 16,
    lineHeight: 22,
    color: colors.primaryDark,
  },
  sheetMeta: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginTop: 8, minHeight: 20 },
  hint: { fontSize: 12, color: colors.textMuted },
  postError: { flex: 1, fontSize: 13, fontWeight: '600', color: colors.error },
  counter: { fontSize: 12, color: colors.textMuted },
  counterLow: { color: colors.error },
  publish: { marginTop: 14, backgroundColor: colors.primary, borderRadius: 16, paddingVertical: 15, alignItems: 'center' },
  publishDisabled: { opacity: 0.45 },
  publishText: { fontSize: 16, fontWeight: '700', color: colors.white },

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
