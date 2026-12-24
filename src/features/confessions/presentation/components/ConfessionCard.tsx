import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../../../config/colors';
import { Confession } from '../../domain/entities/confession.entity';
import { colorFor, timeAgo } from '../../utils/time-ago';
import { Text } from '../../../../components/ui/Text';

interface Props {
  confession: Confession;
  onLike: () => void;
  onMenu: () => void;
}

export const ConfessionCard: React.FC<Props> = ({ confession, onLike, onMenu }) => {
  const tint = colorFor(confession.id);
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={[styles.avatar, { backgroundColor: `${tint}1F` }]}>
          <MaterialCommunityIcons name="incognito" size={18} color={tint} />
        </View>
        <View style={styles.flex}>
          <View style={styles.nameRow}>
            <Text style={styles.name}>Anónimo</Text>
            {confession.isMine ? (
              <View style={styles.minePill}>
                <Text style={styles.mineText}>Tú</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.time}>{timeAgo(confession.createdAt)}</Text>
        </View>
        <TouchableOpacity onPress={onMenu} hitSlop={12} accessibilityLabel="Opciones">
          <MaterialCommunityIcons name="dots-horizontal" size={22} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <Text style={styles.content}>{confession.content}</Text>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.likeButton} onPress={onLike} hitSlop={8} activeOpacity={0.7}>
          <MaterialCommunityIcons
            name={confession.likedByMe ? 'heart' : 'heart-outline'}
            size={20}
            color={confession.likedByMe ? colors.error : colors.textMuted}
          />
          <Text style={[styles.likeText, confession.likedByMe && styles.likeTextActive]}>
            {confession.likeCount > 0 ? confession.likeCount : 'Me gusta'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  avatar: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontSize: 14, fontWeight: '700', color: colors.primaryDark },
  minePill: { backgroundColor: `${colors.primary}14`, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 },
  mineText: { fontSize: 11, fontWeight: '700', color: colors.primary },
  time: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  content: { fontSize: 16, lineHeight: 23, color: colors.primaryDark },
  footer: { flexDirection: 'row', marginTop: 12 },
  likeButton: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  likeText: { fontSize: 14, fontWeight: '600', color: colors.textMuted },
  likeTextActive: { color: colors.error },
});
