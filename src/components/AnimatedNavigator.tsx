import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { valley } from '../config/colors';
import { tick } from '../core/utils/haptics';
import { GeoIcon, GeoIconName } from './ui/GeoIcon';
import { MAX_SCALE_CONTROL, Text } from './ui/Text';

interface AnimatedNavigatorProps {
  currentRoute: string;
  onNavigate: (route: string) => void;
}

// Each feature lives in exactly one tab; the labels match each tab's screen title.
// Route keys are kept from before (e.g. 'posts' is Beneficios) so links and pushes keep working.
const ITEMS: { key: GeoIconName; label: string; accent: string }[] = [
  { key: 'home', label: 'Inicio', accent: valley.achiote },
  // Eventos · Planes · Confesiones
  { key: 'events', label: 'Comunidad', accent: valley.buganvilla },
  // Productos · Arriendos · Empleos
  { key: 'marketplace', label: 'Mercado', accent: valley.maiz },
  // Descuentos · Lugares
  { key: 'posts', label: 'Beneficios', accent: valley.achiote },
  { key: 'rides', label: 'Viajes', accent: valley.maiz },
];

const Item: React.FC<{ item: (typeof ITEMS)[number]; active: boolean; onPress: () => void }> = ({ item, active, onPress }) => {
  const reduced = useReducedMotion();
  const lift = useSharedValue(0);
  useEffect(() => {
    if (active && !reduced) {
      lift.value = withSequence(withTiming(1, { duration: 110 }), withSpring(0, { damping: 9, stiffness: 220 }));
    }
  }, [active, reduced, lift]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: lift.value * -7 }, { scale: 1 + lift.value * 0.1 }] }));
  return (
    <Pressable
      style={styles.item}
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={item.label}>
      <Animated.View style={style}>
        <GeoIcon name={item.key} color={active ? valley.selva : '#8D9A93'} accent={active ? item.accent : '#BFC9C4'} />
      </Animated.View>
      <Text
        style={[styles.label, active && styles.labelActive]}
        numberOfLines={1}
        maxFontSizeMultiplier={MAX_SCALE_CONTROL}
        adjustsFontSizeToFit
        minimumFontScale={0.85}>
        {item.label}
      </Text>
    </Pressable>
  );
};

export const AnimatedNavigator = ({ currentRoute, onNavigate }: AnimatedNavigatorProps) => {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom - 8, 8) }]} accessibilityRole="tablist">
      {ITEMS.map(item => (
        <Item
          key={item.key}
          item={item}
          active={currentRoute === item.key}
          onPress={() => {
            if (currentRoute !== item.key) {tick();}
            onNavigate(item.key);
          }}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingTop: 8,
    paddingHorizontal: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#D5DDE3',
  },
  item: { flex: 1, minHeight: 50, alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { fontSize: 11, fontWeight: '600', color: '#56645D' },
  labelActive: { color: valley.tinta, fontWeight: '700' },
});
