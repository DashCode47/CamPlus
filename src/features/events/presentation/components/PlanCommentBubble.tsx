import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { Avatar } from '../../../trips/presentation/components/Avatar';
import { PlanChatMessage } from '../../domain/entities/plan.entity';

interface PlanCommentBubbleProps {
  comment: PlanChatMessage;
  isOwn: boolean;
  isCreator?: boolean;
  /** Opens what can be done about the person who wrote it. */
  onPerson?: () => void;
}

export const PlanCommentBubble: React.FC<PlanCommentBubbleProps> = ({ comment, isOwn, isCreator = false, onPerson }) => (
  <View style={[styles.row, isOwn && styles.rowOwn]}>
    {!isOwn ? <Avatar name={comment.user?.name} url={comment.user?.avatarUrl} size={36} /> : null}
    <View style={[styles.bubble, isOwn ? styles.bubbleOwn : styles.bubbleOther]}>
      {!isOwn ? (
        <TouchableOpacity
          style={styles.person}
          onPress={onPerson}
          disabled={!onPerson}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={`Bloquear a ${comment.user?.name || 'Usuario'}`}>
          <Text style={styles.name}>
            {comment.user?.name || 'Usuario'}
            {isCreator ? <Text style={styles.role}>, organiza</Text> : null}
          </Text>
          {onPerson ? <MaterialCommunityIcons name="account-cancel-outline" size={18} color="#4C5A53" /> : null}
        </TouchableOpacity>
      ) : null}
      <Text style={[styles.message, isOwn && styles.textOwn]}>{comment.message}</Text>
      <Text style={[styles.time, isOwn && styles.timeOwn]}>
        {new Date(comment.createdAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
      </Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 10, paddingHorizontal: 20 },
  rowOwn: { justifyContent: 'flex-end' },
  bubble: { maxWidth: '78%', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 4 },
  bubbleOther: { backgroundColor: '#FFFFFF', borderTopRightRadius: 24 },
  bubbleOwn: { backgroundColor: valley.selva, borderTopLeftRadius: 24 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  name: { flexShrink: 1, fontSize: 14, fontWeight: '700', color: valley.selva },
  role: { fontWeight: '500', color: '#4C5A53' },
  message: { fontSize: 16, lineHeight: 22, color: valley.tinta },
  textOwn: { color: '#FFFFFF' },
  time: { fontSize: 12, color: '#4C5A53', marginTop: 4, alignSelf: 'flex-end' },
  timeOwn: { color: '#CFE3D8' },
});
