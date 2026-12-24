import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import Animated, { interpolate, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { colors } from '../../../../config/colors';
import { Text } from '../../../../components/ui/Text';
import type { WindowFrame } from './ConfessionBuilding';

interface Props {
  /** The window it comes out of. */
  from: WindowFrame;
  onClose: () => void;
  children: React.ReactNode;
}

/** A window of the building opening up to be read, and closing back into its place. */
export const OpenWindow: React.FC<Props> = ({ from, onClose, children }) => {
  const reduced = useReducedMotion();
  const card = useRef<View>(null);
  const [to, setTo] = useState<WindowFrame | null>(null);
  const open = useSharedValue(0);

  const measure = () => {
    if (!to) {card.current?.measureInWindow((x, y, width, height) => setTo({ x, y, width, height }));}
  };

  useEffect(() => {
    if (to) {open.value = reduced ? withTiming(1, { duration: 120 }) : withSpring(1, { damping: 18, stiffness: 170 });}
  }, [to, reduced, open]);

  const close = useCallback(() => {
    open.value = withTiming(0, { duration: 200 }, () => runOnJS(onClose)());
  }, [open, onClose]);

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => back.remove();
  }, [close]);

  const dim = useAnimatedStyle(() => ({ opacity: Math.min(1, open.value) }));
  const grow = useAnimatedStyle(() => {
    if (!to) {return { opacity: 0 };}
    if (reduced) {return { opacity: open.value };}
    return {
      opacity: interpolate(open.value, [0, 0.25], [0, 1], 'clamp'),
      transform: [
        { translateX: interpolate(open.value, [0, 1], [from.x + from.width / 2 - to.x - to.width / 2, 0]) },
        { translateY: interpolate(open.value, [0, 1], [from.y + from.height / 2 - to.y - to.height / 2, 0]) },
        { scaleX: interpolate(open.value, [0, 1], [from.width / to.width, 1]) },
        { scaleY: interpolate(open.value, [0, 1], [from.height / to.height, 1]) },
      ],
    };
  });

  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      <Animated.View style={[StyleSheet.absoluteFill, styles.dim, dim]} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessible={false} />
        <Animated.View style={grow}>
          <View ref={card} onLayout={measure} collapsable={false}>{children}</View>
        </Animated.View>
        <Animated.View style={dim}>
          <TouchableOpacity style={styles.close} onPress={close} accessibilityRole="button">
            <Text style={styles.closeText}>Cerrar</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  dim: { backgroundColor: 'rgba(12,10,36,0.95)' },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 26, paddingTop: 20, paddingBottom: 110 },
  close: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 24 },
  closeText: { fontSize: 16, fontWeight: '700', color: colors.white },
});
