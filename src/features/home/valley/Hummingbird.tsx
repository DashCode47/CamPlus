import React, { useCallback, useEffect } from 'react';
import { AppState, Pressable, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Canvas, Circle, Group, Path } from '@shopify/react-native-skia';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { valley } from '../../../config/colors';
import { tick } from '../../../core/utils/haptics';

const WIDTH = 130;
const HEIGHT = 100;

interface Props {
  size: number;
  /** Center of the bird, in screen points. */
  x: number;
  y: number;
  /** Looks right instead of left. */
  flip: boolean;
  /** Wings folded: nothing left today. */
  resting: boolean;
  /** Out of view: stop moving to save battery. */
  paused: boolean;
}

/**
 * CamPlus's hummingbird, built from quarter circles and triangles. It hovers
 * looking at the next class, rests on the corn when the day is over, and does a
 * loop when tapped. It only moves while Inicio is on screen.
 */
export const Hummingbird: React.FC<Props> = ({ size, x, y, flip, resting, paused }) => {
  const reduced = useReducedMotion();
  const flap = useSharedValue(0);
  const bob = useSharedValue(0);
  const loop = useSharedValue(0);
  const fold = useSharedValue(resting ? 1 : 0);
  const posX = useSharedValue(x);
  const posY = useSharedValue(y);
  const facing = useSharedValue(flip ? -1 : 1);

  useEffect(() => {
    const spring = { damping: 16, stiffness: 90 };
    posX.value = reduced ? x : withSpring(x, spring);
    posY.value = reduced ? y : withSpring(y, spring);
    facing.value = reduced ? (flip ? -1 : 1) : withTiming(flip ? -1 : 1, { duration: 220 });
    fold.value = reduced ? (resting ? 1 : 0) : withDelay(resting ? 350 : 0, withTiming(resting ? 1 : 0, { duration: 260 }));
  }, [x, y, flip, resting, reduced, posX, posY, facing, fold]);

  useFocusEffect(
    useCallback(() => {
      const stop = () => {
        cancelAnimation(flap);
        cancelAnimation(bob);
      };
      const play = () => {
        stop();
        if (reduced || resting || paused) {
          flap.value = withTiming(0);
          bob.value = withTiming(0);
          return;
        }
        flap.value = withRepeat(withTiming(1, { duration: 85, easing: Easing.linear }), -1, true);
        bob.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }), -1, true);
      };
      play();
      const sub = AppState.addEventListener('change', state => (state === 'active' ? play() : stop()));
      return () => {
        sub.remove();
        stop();
      };
    }, [reduced, resting, paused, flap, bob]),
  );

  const wing = useDerivedValue(() => [
    { rotate: fold.value * 1.75 },
    { scaleY: (1 - fold.value * 0.35) * (1 - flap.value * (1 - fold.value) * 0.62) },
    { scaleX: 1 - fold.value * 0.12 },
  ]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: posX.value - size / 2 },
      { translateY: posY.value - (size * HEIGHT) / WIDTH / 2 + bob.value * -7 - Math.sin(loop.value * Math.PI) * 46 },
      { scaleX: facing.value },
      { rotate: `${loop.value * 360}deg` },
    ],
  }));

  const onPress = () => {
    tick();
    if (reduced) {return;}
    loop.value = withSequence(withTiming(1, { duration: 620, easing: Easing.inOut(Easing.cubic) }), withTiming(0, { duration: 0 }));
  };

  const height = (size * HEIGHT) / WIDTH;
  return (
    <Animated.View style={[styles.bird, { width: size, height }, style]}>
      <Pressable onPress={onPress} accessible={false} style={styles.fill}>
        <Canvas style={styles.fill} pointerEvents="none">
          <Group transform={[{ scale: size / WIDTH }]}>
            <Path path="M2 27 46 33 46 38Z" color={valley.tinta} />
            <Path path="M96 60 128 82 112 84 116 98 88 70Z" color={valley.selva} />
            <Path path="M54 22C82 20 100 46 104 74 74 74 46 64 44 38Z" color="#12A06B" />
            <Path path="M44 38C45 56 62 68 84 72 74 54 66 44 54 48Z" color="#FFFFFF" />
            <Path path="M42 36A13 13 0 0 1 68 36L58 50Q46 48 42 36Z" color={valley.selva} />
            <Path path="M43 39Q48 54 62 53L64 42Z" color={valley.buganvilla} />
            <Circle cx={53} cy={33} r={2.6} color="#FFFFFF" />
            <Group origin={{ x: 68, y: 42 }} transform={wing}>
              <Path path="M68 42V2A40 40 0 0 1 108 42Z" color={valley.maiz} />
              <Path path="M68 42V17A25 25 0 0 1 93 42Z" color={valley.achiote} />
            </Group>
          </Group>
        </Canvas>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  bird: { position: 'absolute', left: 0, top: 0 },
  fill: { flex: 1 },
});
