import React from 'react';
import { StyleSheet, View } from 'react-native';

export const NOTCH = 18;

interface Props {
  /** Color behind the ticket, seen through the notches. */
  background: string;
}

/** Horizontal cut line of a ticket: two notches and dashes between them. */
export const Perforation: React.FC<Props> = ({ background }) => (
  <View style={styles.line} pointerEvents="none">
    <View style={[styles.notch, styles.left, { backgroundColor: background }]} />
    {Array.from({ length: 18 }, (_, i) => <View key={i} style={styles.dash} />)}
    <View style={[styles.notch, styles.right, { backgroundColor: background }]} />
  </View>
);

const styles = StyleSheet.create({
  line: {
    height: NOTCH,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: NOTCH,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  notch: { position: 'absolute', width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2 },
  left: { left: -NOTCH / 2 },
  right: { right: -NOTCH / 2 },
  dash: { width: 7, height: 2, backgroundColor: '#B9C6BF' },
});
