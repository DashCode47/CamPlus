import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../config/colors';
import { Button } from './Button';
import { Text } from './Text';

interface EmptyStateProps {
  icon: string;
  title: string;
  text?: string;
  /** What the person can do about it. */
  action?: { label: string; onPress: () => void; icon?: string };
  style?: StyleProp<ViewStyle>;
}

/** Shown when a list loaded fine and has nothing in it (for errors, use LoadError). */
export const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, text, action, style }) => (
  <View style={[styles.container, style]}>
    <MaterialCommunityIcons name={icon} size={52} color="#A9B5AF" />
    <Text style={styles.title}>{title}</Text>
    {text ? <Text style={styles.text}>{text}</Text> : null}
    {action ? <Button {...action} style={styles.action} /> : null}
  </View>
);

const styles = StyleSheet.create({
  container: { alignItems: 'center', paddingVertical: 40, paddingHorizontal: 32 },
  title: { fontSize: 18, fontWeight: '700', color: colors.text, textAlign: 'center', marginTop: 12 },
  text: { fontSize: 14, lineHeight: 20, color: colors.textSecondary, textAlign: 'center', marginTop: 6 },
  action: { marginTop: 20 },
});
