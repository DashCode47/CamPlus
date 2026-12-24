import React from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../../../../components/ui/Text';
import { askToBlock, firstName, Person } from '../../blocks';

interface Props {
  person: Person;
  onBlocked?: () => void;
  /** Only the icon, for rows of people. */
  compact?: boolean;
}

/** "Bloquear a María". Do not render it for the signed-in student. */
export const BlockLink: React.FC<Props> = ({ person, onBlocked, compact }) => (
  <TouchableOpacity
    style={[styles.link, compact && styles.compact]}
    onPress={() => askToBlock(person, onBlocked)}
    accessibilityRole="button"
    accessibilityLabel={`Bloquear a ${firstName(person.name)}`}>
    <MaterialCommunityIcons name="account-cancel-outline" size={compact ? 22 : 18} color="#4C5A53" />
    {compact ? null : <Text style={styles.text}>Bloquear a {firstName(person.name)}</Text>}
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  link: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  compact: { width: 44 },
  text: { fontSize: 14, fontWeight: '600', color: '#4C5A53' },
});
