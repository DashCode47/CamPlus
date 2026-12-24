import React from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import { colors } from '../../config/colors';
import { MAX_SCALE_CONTROL, Text } from './Text';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
}

/** Filter chip: 36 pt tall, with a touch area of 44. */
export const Chip: React.FC<ChipProps> = ({ label, selected = false, onPress }) => (
  <TouchableOpacity
    style={[styles.chip, selected && styles.selected]}
    onPress={onPress}
    activeOpacity={0.8}
    hitSlop={{ top: 4, bottom: 4 }}
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{ selected }}>
    <Text style={[styles.label, selected && styles.labelSelected]} maxFontSizeMultiplier={MAX_SCALE_CONTROL}>
      {label}
    </Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  chip: {
    minHeight: 36,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selected: { borderColor: colors.primary, backgroundColor: `${colors.primary}14` },
  label: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  labelSelected: { color: colors.primary, fontWeight: '700' },
});
