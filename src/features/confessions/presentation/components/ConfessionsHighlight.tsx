import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../../../config/colors';
import { useConfessionStore } from '../store/confession.store';
import { colorFor, timeAgo } from '../../utils/time-ago';
import { pickHighlights } from '../../utils/highlights';
import { Text } from '../../../../components/ui/Text';

const NIGHT = '#1E1A2B';
const CARD_WIDTH = 240;

interface Props {
  /** Opens the confessions feed. */
  onOpen: () => void;
  /** Opens the feed with the composer ready. */
  onCompose: () => void;
}

/** Home section that puts confessions in front of everyone, in its own dark style. */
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
      <View style={styles.header}>
        <View style={styles.badge}>
          <MaterialCommunityIcons name="incognito" size={20} color={colors.accent} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.title}>Confesiones</Text>
          <Text style={styles.subtitle}>Lo que la U dice en anónimo</Text>
        </View>
        <TouchableOpacity onPress={onOpen} hitSlop={8} style={styles.seeAll} accessibilityRole="button">
          <Text style={styles.seeAllText}>Ver todas</Text>
          <MaterialCommunityIcons name="chevron-right" size={18} color={colors.accent} />
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        snapToInterval={CARD_WIDTH + 10}
        decelerationRate="fast">
        {items.map(c => {
          const tint = colorFor(c.id);
          return (
            <TouchableOpacity key={c.id} style={styles.card} activeOpacity={0.85} onPress={onOpen}>
              <View style={styles.cardHeader}>
                <View style={[styles.avatar, { backgroundColor: `${tint}40` }]}>
                  <MaterialCommunityIcons name="incognito" size={14} color={colors.white} />
                </View>
                <Text style={styles.cardMeta}>Anónimo · {timeAgo(c.createdAt)}</Text>
              </View>
              <Text style={styles.cardText} numberOfLines={4}>
                {c.content}
              </Text>
              <View style={styles.cardFooter}>
                <MaterialCommunityIcons
                  name={c.likedByMe ? 'heart' : 'heart-outline'}
                  size={16}
                  color={c.likedByMe ? colors.error : 'rgba(255,255,255,0.6)'}
                />
                <Text style={styles.likes}>{c.likeCount}</Text>
              </View>
            </TouchableOpacity>
          );
        })}

        {/* Always last (or alone when there are none yet): invite to post */}
        <TouchableOpacity
          style={[styles.card, styles.ctaCard, items.length === 0 && styles.ctaAlone]}
          activeOpacity={0.85}
          onPress={failed ? () => fetchFeed() : onCompose}
          accessibilityRole="button">
          <MaterialCommunityIcons name={failed ? 'wifi-off' : 'message-draw'} size={28} color={colors.accent} />
          <Text style={styles.ctaTitle}>
            {failed ? 'No pudimos cargarlas' : items.length === 0 ? 'Sé el primero en confesar' : '¿Algo que confesar?'}
          </Text>
          <Text style={styles.ctaText}>{failed ? 'Revisa tu conexión.' : 'Nadie sabe quién eres.'}</Text>
          <View style={styles.ctaButton}>
            <Text style={styles.ctaButtonText}>{failed ? 'Reintentar' : 'Confesar'}</Text>
          </View>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  panel: {
    marginHorizontal: 20,
    marginBottom: 28,
    paddingVertical: 16,
    borderRadius: 24,
    backgroundColor: NIGHT,
    overflow: 'hidden',
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, marginBottom: 14 },
  badge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(247,182,52,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: { fontSize: 18, fontWeight: '800', color: colors.white },
  subtitle: { fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.6)', marginTop: 1 },
  seeAll: { flexDirection: 'row', alignItems: 'center' },
  seeAllText: { fontSize: 14, fontWeight: '700', color: colors.accent },
  row: { paddingHorizontal: 16, gap: 10 },
  card: {
    width: CARD_WIDTH,
    minHeight: 150,
    padding: 14,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  avatar: { width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  cardMeta: { fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.6)' },
  cardText: { flex: 1, fontSize: 15, lineHeight: 21, color: colors.white },
  cardFooter: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 10 },
  likes: { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.75)' },
  ctaCard: {
    width: 180,
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: 'rgba(247,182,52,0.1)',
    borderColor: 'rgba(247,182,52,0.35)',
    borderStyle: 'dashed',
  },
  ctaAlone: { width: CARD_WIDTH + 40 },
  ctaTitle: { fontSize: 16, fontWeight: '800', color: colors.white, marginTop: 4 },
  ctaText: { fontSize: 13, color: 'rgba(255,255,255,0.65)' },
  ctaButton: {
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.accent,
  },
  ctaButtonText: { fontSize: 14, fontWeight: '800', color: colors.primaryDark },
});
