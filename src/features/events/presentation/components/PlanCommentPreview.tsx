import React from 'react';
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { Avatar } from '../../../trips/presentation/components/Avatar';
import { PlanChatMessage } from '../../domain/entities/plan.entity';

interface PlanCommentPreviewProps {
  comments: PlanChatMessage[];
  /** All comments in the chat (the preview shows only the last few). */
  totalCount?: number;
  loading: boolean;
  canComment: boolean;
  onViewAll: () => void;
  /** Left out when the student cannot join from here. */
  onJoinToComment?: () => void;
}

export const PlanCommentPreview: React.FC<PlanCommentPreviewProps> = ({ comments, totalCount, loading, canComment, onViewAll, onJoinToComment }) => (
  <View style={styles.container}>
    <Text style={styles.title} accessibilityRole="header">Comentarios</Text>
    {!canComment ? (
      <TouchableOpacity style={styles.box} onPress={onJoinToComment} disabled={!onJoinToComment} activeOpacity={0.8} accessibilityRole="button">
        <MaterialCommunityIcons name="lock-outline" size={22} color={valley.selva} />
        <Text style={styles.boxText}>Solo los ve quien va al plan.</Text>
      </TouchableOpacity>
    ) : loading && comments.length === 0 ? (
      <ActivityIndicator color={valley.selva} style={styles.loader} />
    ) : (
      <TouchableOpacity style={styles.box} onPress={onViewAll} activeOpacity={0.8} accessibilityRole="button">
        <View style={styles.list}>
          {comments.map(comment => (
            <View key={comment.id} style={styles.comment}>
              <Avatar name={comment.user?.name} url={comment.user?.avatarUrl} size={32} />
              <View style={styles.texts}>
                <Text style={styles.name} numberOfLines={1}>{comment.user?.name || 'Usuario'}</Text>
                <Text style={styles.message} numberOfLines={2}>{comment.message}</Text>
              </View>
            </View>
          ))}
          <View style={styles.more}>
            <Text style={styles.moreText}>
              {comments.length === 0 ? 'Escribe el primero' : `Ver los comentarios (${totalCount ?? comments.length})`}
            </Text>
            <MaterialCommunityIcons name="arrow-right" size={20} color={valley.selva} />
          </View>
        </View>
      </TouchableOpacity>
    )}
  </View>
);

const styles = StyleSheet.create({
  container: { marginTop: 26, marginBottom: 8 },
  title: { fontSize: 26, fontWeight: '800', color: valley.tinta, letterSpacing: -0.3, marginBottom: 10 },
  loader: { paddingVertical: 20 },
  box: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16, borderRadius: 4, borderBottomRightRadius: 30, backgroundColor: '#FFFFFF' },
  boxText: { flex: 1, fontSize: 16, color: '#33413A' },
  list: { flex: 1, gap: 14 },
  comment: { flexDirection: 'row', gap: 10 },
  texts: { flex: 1 },
  name: { fontSize: 15, fontWeight: '700', color: valley.tinta },
  message: { fontSize: 15, lineHeight: 20, color: '#33413A' },
  more: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  moreText: { flexShrink: 1, fontSize: 16, fontWeight: '700', color: valley.selva },
});
