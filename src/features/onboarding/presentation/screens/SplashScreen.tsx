import React, { useEffect } from 'react';
import { StatusBar, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Easing, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { HorizontalIcon } from '../../../../assets/svg/HorizontalIcon';
import { Text } from '../../../../components/ui/Text';
import { ValleyScene } from '../../../home/valley/ValleyScene';
import { SCENE_HEIGHT, SCENE_WIDTH } from '../../../home/valley/valley-scene';

const NIGHT = 4.9;
/** The last hour at which white still reads well on the sky. */
const DAWN = 6.3;
// Starts earlier than in Inicio, so the sun is already over the mountains at dawn.
const RANGE = { start: 4.6, end: 18.5 };

/** While the session loads, the sun comes up over the valley. */
export const SplashScreen = () => {
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const hour = useSharedValue(reduced ? DAWN : NIGHT);
  const still = useSharedValue(0);

  useEffect(() => {
    if (!reduced) {hour.value = withTiming(DAWN, { duration: 1600, easing: Easing.out(Easing.quad) });}
  }, [reduced, hour]);

  return (
    <View style={styles.container} accessible accessibilityLabel="CamPlus, cargando">
      <StatusBar barStyle="light-content" />
      <ValleyScene
        width={width}
        offsetTop={Math.max(0, height - (SCENE_HEIGHT * width) / SCENE_WIDTH)}
        hour={hour}
        scrollY={still}
        stops={[]}
        range={RANGE}
        shownHour={DAWN}
        target={null}
        ink="#FFFFFF"
      />
      <View style={[styles.brand, { top: height * 0.24 }]}>
        <HorizontalIcon width={248} height={50} color="#FFFFFF" />
        <Text style={styles.tagline}>Conectando tu futuro</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1B1950' },
  brand: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: 12 },
  tagline: { fontSize: 17, fontWeight: '600', color: '#FFFFFF' },
});
