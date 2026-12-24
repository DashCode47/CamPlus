import React, { useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { thud } from '../../../../core/utils/haptics';
import { Confession } from '../../domain/entities/confession.entity';
import { BUILDING_COLUMNS, brightness, lampFor, silhouetteFor, windowSlots } from '../../utils/window-light';
import { Silhouette } from './NightFacade';

/** Where a window is on the screen. */
export interface WindowFrame { x: number; y: number; width: number; height: number }

const LitWindow: React.FC<{ confession: Confession; onOpen: (frame: WindowFrame) => void }> = ({ confession, onOpen }) => {
  const ref = useRef<View>(null);
  const level = brightness(confession.likeCount);
  const lamp = lampFor(confession.id);
  return (
    <Pressable
      ref={ref}
      style={styles.window}
      onPress={() => {
        thud();
        ref.current?.measureInWindow((x, y, width, height) => onOpen({ x, y, width, height }));
      }}>
      {/* The entrance animates the opacity, so the brightness goes on a view of its own. */}
      <Animated.View entering={FadeIn.duration(700)} style={styles.fill}>
        <View style={[styles.light, { backgroundColor: lamp, shadowColor: lamp, opacity: level, shadowRadius: 14 * level }]} />
        <View style={styles.behind}>
          <Silhouette kind={silhouetteFor(confession.id)} />
        </View>
      </Animated.View>
    </Pressable>
  );
};

interface Props {
  confessions: Confession[];
  onOpen: (confession: Confession, frame: WindowFrame) => void;
}

/**
 * The building at night: every lit window is a confession, brighter the more it is liked.
 * Hidden from screen readers, because the list below it has the same confessions in order.
 */
export const ConfessionBuilding: React.FC<Props> = ({ confessions, onOpen }) => {
  const slots = windowSlots(confessions);
  return (
    <View style={styles.building} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: slots.length / BUILDING_COLUMNS }, (_, row) => (
        <View key={row} style={styles.floor}>
          {slots.slice(row * BUILDING_COLUMNS, (row + 1) * BUILDING_COLUMNS).map((confession, i) =>
            confession
              ? <LitWindow key={confession.id} confession={confession} onOpen={frame => onOpen(confession, frame)} />
              : <View key={i} style={styles.window} />,
          )}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  building: { gap: 12 },
  floor: { flexDirection: 'row', gap: 10 },
  window: { flex: 1, aspectRatio: 0.8, backgroundColor: '#2A2660', borderRadius: 2 },
  // Warm under the light, so a dim window reads as a weak lamp and not as gray.
  fill: { flex: 1, borderRadius: 2, backgroundColor: '#7A4218' },
  light: { flex: 1, borderRadius: 2, shadowOpacity: 0.8, shadowOffset: { width: 0, height: 0 } },
  behind: { position: 'absolute', right: 2, bottom: 0, width: 44, height: 64, transform: [{ scale: 0.6 }], transformOrigin: 'right bottom' },
});
