import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';

interface Props {
  price: string;
  size?: 'small' | 'large';
  style?: StyleProp<ViewStyle>;
}

/** The price on a paper tag, slightly crooked, as tied by hand. */
export const PriceTag: React.FC<Props> = ({ price, size = 'small', style }) => (
  // Without a price it is a plain label: only real prices get the yellow.
  <View style={[styles.tag, size === 'large' && styles.tagLarge, !/\d/.test(price) && styles.blank, style]}>
    <View style={[styles.hole, size === 'large' && styles.holeLarge]} />
    <Text style={[styles.price, size === 'large' && styles.priceLarge]} numberOfLines={1}>{price}</Text>
  </View>
);

const styles = StyleSheet.create({
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 7,
    minHeight: 34,
    paddingLeft: 9,
    paddingRight: 12,
    backgroundColor: valley.maiz,
    borderRadius: 3,
    borderTopLeftRadius: 17,
    borderBottomLeftRadius: 17,
    transform: [{ rotate: '-3deg' }],
  },
  tagLarge: { minHeight: 54, gap: 11, paddingLeft: 14, paddingRight: 20, borderTopLeftRadius: 27, borderBottomLeftRadius: 27 },
  blank: { backgroundColor: '#D8E4DE' },
  hole: { width: 7, height: 7, borderRadius: 4, backgroundColor: valley.tinta },
  holeLarge: { width: 11, height: 11, borderRadius: 6 },
  price: { fontSize: 19, fontWeight: '800', color: valley.tinta, letterSpacing: -0.3, flexShrink: 1 },
  priceLarge: { fontSize: 32, letterSpacing: -0.8 },
});
