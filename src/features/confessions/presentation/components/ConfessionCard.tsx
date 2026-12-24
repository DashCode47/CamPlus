import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { valley } from '../../../../config/colors';
import { thud } from '../../../../core/utils/haptics';
import { Confession } from '../../domain/entities/confession.entity';
import { lampFor, silhouetteFor } from '../../utils/window-light';
import { timeAgo } from '../../utils/time-ago';
import { Text } from '../../../../components/ui/Text';
import { Silhouette } from './NightFacade';

/** Short confessions are read like a headline; long ones, like a letter. */
const HEADLINE_LENGTH = 110;

interface Props {
  confession: Confession;
  onLike: () => void;
  onMenu: () => void;
}

/** A confession as a lit window: the more it is liked, the wider its light. */
export const ConfessionCard: React.FC<Props> = ({ confession, onLike, onMenu }) => (
  <View
    style={[
      styles.window,
      { backgroundColor: lampFor(confession.id), shadowRadius: Math.min(26, 6 + confession.likeCount * 2) },
    ]}>
    <View style={styles.header}>
      <Text style={styles.time}>
        {confession.isMine ? 'Tu confesión, ' : ''}{timeAgo(confession.createdAt)}
      </Text>
      <TouchableOpacity style={styles.menu} onPress={onMenu} accessibilityRole="button" accessibilityLabel="Opciones">
        <MaterialCommunityIcons name="dots-horizontal" size={24} color={valley.noche} />
      </TouchableOpacity>
    </View>

    <Text style={confession.content.length <= HEADLINE_LENGTH ? styles.headline : styles.letter}>
      {confession.content}
    </Text>

    <View style={styles.sill}>
      <TouchableOpacity
        style={styles.like}
        onPress={() => {
          thud();
          onLike();
        }}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityState={{ selected: confession.likedByMe }}
        accessibilityLabel={`Me gusta, ${confession.likeCount}`}>
        <MaterialCommunityIcons name={confession.likedByMe ? 'heart' : 'heart-outline'} size={24} color={valley.noche} />
        <Text style={styles.likeText}>{confession.likeCount > 0 ? confession.likeCount : 'Me gusta'}</Text>
      </TouchableOpacity>
      <Silhouette kind={silhouetteFor(confession.id)} />
    </View>
  </View>
);

const styles = StyleSheet.create({
  window: {
    borderRadius: 4,
    paddingLeft: 18,
    paddingRight: 14,
    marginBottom: 18,
    shadowColor: valley.maiz,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  time: { fontSize: 14, fontWeight: '600', color: valley.noche },
  menu: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -8 },
  headline: { fontSize: 25, lineHeight: 27, fontWeight: '700', color: valley.noche, letterSpacing: -0.2 },
  letter: { fontSize: 17, lineHeight: 24, fontWeight: '500', color: valley.noche },
  sill: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 10 },
  like: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, minWidth: 44, marginBottom: 8 },
  likeText: { fontSize: 16, fontWeight: '700', color: valley.noche },
});
