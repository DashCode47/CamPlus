import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../../../../components/ui/Text';
import { categoryMeta } from '../utils/plan-format';

interface Props {
  category?: string;
  when: string;
  title: string;
  place?: string | null;
  /** Dimmed title, for a plan that has no name yet. */
  placeholder?: boolean;
  size?: 'large' | 'small';
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

/** The plan as a poster in its category's color: when first, then what. */
export const PlanHero: React.FC<Props> = ({ category, when, title, place, placeholder, size = 'large', style, children }) => {
  const { color, ink, icon } = categoryMeta(category);
  const large = size === 'large';
  return (
    <View style={[styles.hero, large && styles.heroLarge, { backgroundColor: color }, style]}>
      <MaterialCommunityIcons name={icon} size={large ? 150 : 104} color={ink} style={[styles.icon, large && styles.iconLarge]} />
      <Text style={[styles.when, { color: ink }]}>{when}</Text>
      <Text style={[styles.title, large && styles.titleLarge, { color: ink }, placeholder && styles.placeholder]} accessibilityRole="header">{title}</Text>
      {place ? <Text style={[styles.place, { color: ink }]}>{place}</Text> : null}
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  hero: { padding: 16, paddingRight: 84, minHeight: 116, overflow: 'hidden' },
  heroLarge: { padding: 20, paddingRight: 72, minHeight: 168 },
  // Bigger than its corner on purpose: it is a shape more than an icon.
  icon: { position: 'absolute', right: -20, bottom: -18, opacity: 0.28 },
  iconLarge: { right: -26, bottom: -26 },
  when: { fontSize: 18, fontWeight: '700' },
  title: { fontSize: 24, lineHeight: 26, fontWeight: '800', letterSpacing: -0.3, marginTop: 4 },
  titleLarge: { fontSize: 33, lineHeight: 35, letterSpacing: -0.7 },
  placeholder: { opacity: 0.75 },
  place: { fontSize: 16, fontWeight: '600', marginTop: 6 },
});
