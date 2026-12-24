import React, { useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { Text } from '../../../components/ui/Text';
import { ValleyScene } from './ValleyScene';
import { ClassStop, DAY_START, SCENE_WIDTH, SUNSET, inkAt } from './valley-scene';

const DAY = { start: DAY_START, end: SUNSET };
const NO_STOPS: ClassStop[] = [];

interface Props {
  /** Part of the scene that shows, in scene points (the grid is 340 wide). */
  top: number;
  bottom: number;
  /** The sun travels here when it changes. */
  hour: number;
  stops?: ClassStop[];
  /** Hours the path covers, when it is not the plain daylight. */
  range?: { start: number; end: number };
  /** Hour of the stop to point out. */
  target?: number | null;
  children?: React.ReactNode;
}

/** A strip of the valley for screens that are not Inicio. Decorative: screen readers skip the drawing. */
export const ValleyBand: React.FC<Props> = ({ top, bottom, hour, stops = NO_STOPS, range = DAY, target = null, children }) => {
  const { width } = useWindowDimensions();
  const scale = width / SCENE_WIDTH;
  const reduced = useReducedMotion();
  const sun = useSharedValue(hour);
  const still = useSharedValue(0);

  useEffect(() => {
    sun.value = reduced ? hour : withTiming(hour, { duration: 900 });
  }, [hour, reduced, sun]);

  return (
    <View style={[styles.band, { height: (bottom - top) * scale }]}>
      <View style={{ marginTop: -top * scale }} pointerEvents="none">
        <ValleyScene
          width={width}
          offsetTop={0}
          hour={sun}
          scrollY={still}
          stops={stops}
          range={range}
          shownHour={hour}
          target={target}
          ink={inkAt(hour)}
        />
      </View>
      {stops.map(s => s.label && s.time ? (
        <Text
          key={s.id}
          allowFontScaling={false}
          accessible={false}
          style={[styles.time, { left: s.label.x * scale - 30, top: (s.label.y - top) * scale - 9, color: inkAt(hour) }]}>
          {s.time}
        </Text>
      ) : null)}
      {children ? <View style={StyleSheet.absoluteFill} pointerEvents="box-none">{children}</View> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  band: { overflow: 'hidden' },
  time: { position: 'absolute', width: 60, textAlign: 'center', fontSize: 13, fontWeight: '700' },
});
