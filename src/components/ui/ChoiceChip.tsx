import React from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors, valley } from '../../config/colors';
import { tick } from '../../core/utils/haptics';
import { Text } from './Text';

interface Props {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** Shown until it is selected; then it is a check. */
  icon?: string;
}

/** An answer to pick in a form (interests, gender). To filter a list, use Chip. */
export const ChoiceChip: React.FC<Props> = ({ label, selected, onPress, icon }) => (
  <TouchableOpacity
    style={[styles.chip, selected && styles.selected]}
    onPress={() => { tick(); onPress(); }}
    activeOpacity={0.8}
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{ selected }}>
    {selected || icon ? (
      <MaterialCommunityIcons name={selected ? 'check' : icon!} size={18} color={selected ? colors.white : valley.selva} />
    ) : null}
    <Text style={[styles.label, selected && styles.labelSelected]}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: 4,
    borderTopRightRadius: 22,
    backgroundColor: colors.white,
  },
  selected: { backgroundColor: valley.selva },
  label: { fontSize: 16, fontWeight: '600', color: valley.tinta },
  labelSelected: { color: colors.white },
});
