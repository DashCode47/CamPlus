import React from 'react';
import { StyleSheet, View } from 'react-native';
import { valley } from '../../../../config/colors';

const MAX = 10;

interface Props {
  taken?: number;
  free: number;
  size?: 'small' | 'large';
}

/** One seat per place in the car: filled when someone is in it. Say the number in text next to it. */
export const Seats: React.FC<Props> = ({ taken = 0, free, size = 'small' }) => {
  const total = Math.min(MAX, taken + free);
  return (
    <View style={styles.row} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={[styles.seat, size === 'large' && styles.large, i < taken ? styles.taken : styles.free]} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  seat: { width: 16, height: 18, borderTopLeftRadius: 8, borderTopRightRadius: 8, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 },
  large: { width: 26, height: 30, borderTopLeftRadius: 13, borderTopRightRadius: 13, borderBottomLeftRadius: 4, borderBottomRightRadius: 4 },
  taken: { backgroundColor: valley.selva },
  free: { borderWidth: 1.5, borderColor: '#7F938A', backgroundColor: '#FFFFFF' },
});
