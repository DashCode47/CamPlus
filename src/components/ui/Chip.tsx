import React from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import { colors, valley } from '../../config/colors';
import { MAX_SCALE_CONTROL, Text } from './Text';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  /** Background when selected, and the text read on it. */
  color?: string;
  ink?: string;
}

/** Filter chip: 36 pt tall, with a touch area of 44. */
export const Chip: React.FC<ChipProps> = ({ label, selected = false, onPress, color = valley.selva, ink = colors.white }) => (
  <TouchableOpacity
    style={[styles.chip, selected && { backgroundColor: color }]}
    onPress={onPress}
    activeOpacity={0.8}
    hitSlop={{ top: 4, bottom: 4 }}
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{ selected }}>
    <Text style={[styles.label, selected && [styles.labelSelected, { color: ink }]]} maxFontSizeMultiplier={MAX_SCALE_CONTROL}>
      {label}
    </Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  chip: {
    minHeight: 36,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 4,
    borderTopRightRadius: 18,
    backgroundColor: colors.white,
  },
  label: { fontSize: 14, fontWeight: '600', color: '#4C5A53' },
  labelSelected: { fontWeight: '700' },
});
