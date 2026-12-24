import React, { useEffect, useRef, useState } from 'react';
import { GestureResponderEvent, Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { thud } from '../../../../core/utils/haptics';

const STRIPS = 7;
const HEIGHT = 92;
const FALL_MS = 420;

interface Props {
  color: string;
  ink: string;
  /** Which strip someone already took. */
  taken: number;
  accessibilityLabel: string;
  onTear: () => void;
}

/** The strips at the bottom of a flyer. Touching one tears it off and applies. */
export const TearStrips: React.FC<Props> = ({ color, ink, taken, accessibilityLabel, onTear }) => {
  const [torn, setTorn] = useState<number | null>(null);
  const [width, setWidth] = useState(0);
  const fall = useSharedValue(0);
  const reduced = useReducedMotion();
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tear = (e: GestureResponderEvent) => {
    if (torn !== null) {return;}
    thud();
    if (reduced) {
      onTear();
      return;
    }
    const touched = width ? Math.floor((e.nativeEvent.locationX / width) * STRIPS) : 0;
    const index = Math.min(STRIPS - 1, Math.max(0, touched || 0));
    setTorn(index === taken % STRIPS ? (index + 1) % STRIPS : index);
    fall.value = 0;
    fall.value = withTiming(1, { duration: FALL_MS, easing: Easing.in(Easing.quad) });
    timers.current = [
      setTimeout(onTear, FALL_MS),
      // Back in place for when the student returns.
      setTimeout(() => { fall.value = 0; setTorn(null); }, FALL_MS + 1500),
    ];
  };

  const falling = useAnimatedStyle(() => ({
    opacity: 1 - fall.value,
    transform: [{ translateY: fall.value * 70 }, { rotate: `${fall.value * 24}deg` }],
  }));

  return (
    <Pressable
      style={styles.row}
      onPress={tear}
      onLayout={e => setWidth(e.nativeEvent.layout.width)}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}>
      {Array.from({ length: STRIPS }, (_, i) => (
        <View key={i} style={styles.slot} pointerEvents="none">
          {i === taken % STRIPS ? null : (
            <Animated.View style={[styles.strip, { backgroundColor: color }, i === torn && falling]}>
              <Text style={[styles.word, { color: ink }]} numberOfLines={1} allowFontScaling={false}>Postular</Text>
            </Animated.View>
          )}
        </View>
      ))}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', height: HEIGHT, gap: 2, marginTop: 2 },
  slot: { flex: 1 },
  strip: { flex: 1, alignItems: 'center', justifyContent: 'center', borderBottomLeftRadius: 2, borderBottomRightRadius: 2 },
  word: { width: HEIGHT - 10, textAlign: 'center', fontSize: 15, fontWeight: '700', color: valley.tinta, transform: [{ rotate: '-90deg' }] },
});
