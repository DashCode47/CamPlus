import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors, valley } from '../../../../config/colors';
import { useConfessionStore } from '../store/confession.store';
import { timeAgo } from '../../utils/time-ago';
import { lampFor, silhouetteFor } from '../../utils/window-light';
import { pickHighlights } from '../../utils/highlights';
import { Text } from '../../../../components/ui/Text';
import { NightFacade, Silhouette } from './NightFacade';

const WINDOW_WIDTH = 216;
const GAP = 14;

interface Props {
  /** Opens the confessions feed. */
  onOpen: () => void;
  /** Opens the feed with the composer ready. */
  onCompose: () => void;
}

/** Home section where each confession is a lit window of a building at night. */
export const ConfessionsHighlight: React.FC<Props> = ({ onOpen, onCompose }) => {
  const confessions = useConfessionStore(s => s.confessions);
  const fetchFeed = useConfessionStore(s => s.fetchFeed);
  const error = useConfessionStore(s => s.error);

  useEffect(() => {
    fetchFeed();
  }, [fetchFeed]);

  const items = useMemo(() => pickHighlights(confessions), [confessions]);
  const failed = !!error && confessions.length === 0;

  return (
    <View style={styles.panel}>
      <NightFacade lit={confessions.length} />
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">Confesiones</Text>
        <TouchableOpacity onPress={onOpen} hitSlop={10} accessibilityRole="button">
          <Text style={styles.seeAll}>Ver todas</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        snapToInterval={WINDOW_WIDTH + GAP}
        decelerationRate="fast">
        {items.map(c => (
          <TouchableOpacity
            key={c.id}
            style={[styles.window, { backgroundColor: lampFor(c.id), shadowRadius: Math.min(26, 10 + c.likeCount * 2) }]}
            activeOpacity={0.85}
            onPress={onOpen}>
            <Text style={styles.confession} numberOfLines={5}>{c.content}</Text>
            <View style={styles.sill}>
              <View style={styles.flex}>
                <Text style={styles.meta}>{timeAgo(c.createdAt)}</Text>
                <View style={styles.likes} accessible accessibilityLabel={`${c.likeCount} me gusta`}>
                  <MaterialCommunityIcons name={c.likedByMe ? 'heart' : 'heart-outline'} size={17} color={valley.noche} />
                  <Text style={styles.meta}>{c.likeCount}</Text>
                </View>
              </View>
              <Silhouette kind={silhouetteFor(c.id)} />
            </View>
          </TouchableOpacity>
        ))}

        {/* Always last (or alone when there are none yet): the window still dark is yours. */}
        <TouchableOpacity
          style={[styles.window, styles.dark, items.length === 0 && styles.alone]}
          activeOpacity={0.85}
          onPress={failed ? () => fetchFeed() : onCompose}
          accessibilityRole="button">
          <Text style={[styles.confession, styles.light]}>
            {failed ? 'No pudimos cargarlas' : items.length === 0 ? 'Enciende la primera ventana' : 'Esta ventana es tuya'}
          </Text>
          <View>
            <Text style={styles.darkText}>{failed ? 'Revisa tu conexión.' : 'Nadie sabe quién eres.'}</Text>
            <View style={styles.button}>
              <Text style={styles.buttonText}>{failed ? 'Reintentar' : 'Confesar'}</Text>
            </View>
          </View>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  panel: { marginBottom: 32, paddingBottom: 26, backgroundColor: valley.noche },
  header: {
    flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between',
    paddingHorizontal: 22, marginTop: 18, marginBottom: 14,
  },
  title: { fontSize: 30, fontWeight: '800', color: colors.white, letterSpacing: -0.4 },
  seeAll: { fontSize: 15, fontWeight: '700', color: valley.maiz },
  row: { paddingHorizontal: 22, gap: GAP },
  window: {
    width: WINDOW_WIDTH,
    minHeight: 226,
    padding: 18,
    paddingBottom: 0,
    justifyContent: 'space-between',
    borderRadius: 4,
    shadowColor: valley.maiz,
    shadowOpacity: 0.55,
    shadowOffset: { width: 0, height: 0 },
  },
  confession: { fontSize: 21, lineHeight: 23, fontWeight: '700', color: valley.noche, letterSpacing: -0.2 },
  sill: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 12 },
  meta: { fontSize: 13, fontWeight: '600', color: valley.noche },
  likes: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3, marginBottom: 16 },
  dark: { backgroundColor: '#2A2660', paddingBottom: 18, shadowOpacity: 0 },
  alone: { width: 300 },
  light: { color: colors.white },
  darkText: { fontSize: 14, color: '#CFCDEB', marginBottom: 12 },
  button: { alignSelf: 'flex-start', backgroundColor: valley.maiz, borderRadius: 4, borderTopRightRadius: 20, paddingHorizontal: 20, paddingVertical: 11 },
  buttonText: { fontSize: 15, fontWeight: '700', color: valley.noche },
});
