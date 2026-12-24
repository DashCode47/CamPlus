import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { valley } from '../../../../config/colors';
import { Road, fieldPaths, lightAt, roadFor, roadPath, roadStops } from '../../utils/route-art';

const DRIVE_MS = 2600;
const CAR = { width: 38, height: 22 };

interface Props {
  /** Same id, same fields and same road. */
  id: string;
  width: number;
  height: number;
  /** Departure: gives the map its light. */
  date: Date;
  road?: Road;
  /** With a number the car shows up; changing it makes the car drive the route again. */
  drive?: number;
}

/** A trip's route, seen from above. Decorative: the card says the same in text. */
export const RouteMap: React.FC<Props> = React.memo(({ id, width, height, date, road, drive }) => {
  const light = lightAt(date);
  const big = height > 150;
  const line = useMemo(() => road ?? roadFor(id, width, height), [road, id, width, height]);
  const fields = useMemo(() => fieldPaths(id, width, height, big ? 62 : 46, light.fields), [id, width, height, big, light]);
  const d = roadPath(line);
  const start = line[0];
  const end = line[line.length - 1];
  const wide = big ? 16 : 11;

  return (
    <View style={{ width, height }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={width} height={height}>
        <Rect width={width} height={height} fill={light.base} />
        {fields.map(f => <Path key={f.color} d={f.d} fill={f.color} />)}
        <Path d={d} fill="none" stroke={light.edge} strokeWidth={wide + 8} strokeLinecap="round" />
        <Path d={d} fill="none" stroke={light.road} strokeWidth={wide} strokeLinecap="round" />
        <Path d={d} fill="none" stroke={valley.maiz} strokeWidth={2} strokeDasharray="8 8" />
        {[{ p: start, color: light.start }, { p: end, color: light.end }].map(({ p, color }, i) => (
          <Circle key={i} cx={p.x} cy={p.y} r={big ? 12 : 9} fill={color} stroke="#FFFFFF" strokeWidth={big ? 4 : 3} />
        ))}
      </Svg>
      {drive !== undefined ? <Car road={line} drive={drive} /> : null}
    </View>
  );
});
RouteMap.displayName = 'RouteMap';

const Car: React.FC<{ road: Road; drive: number }> = ({ road, drive }) => {
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);
  const track = useMemo(() => {
    const stops = roadStops(road);
    return { at: stops.map((_, i) => i / (stops.length - 1)), x: stops.map(s => s.x), y: stops.map(s => s.y), angle: stops.map(s => s.angle) };
  }, [road]);

  useEffect(() => {
    // Parked before the end, so it never covers the destination.
    if (reduced) {
      progress.value = 0.5;
      return;
    }
    progress.value = 0.08;
    progress.value = withTiming(0.86, { duration: DRIVE_MS, easing: Easing.inOut(Easing.cubic) });
  }, [drive, reduced, progress]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(progress.value, track.at, track.x) - CAR.width / 2 },
      { translateY: interpolate(progress.value, track.at, track.y) - CAR.height / 2 },
      { rotate: `${interpolate(progress.value, track.at, track.angle)}deg` },
    ],
  }));

  return (
    <Animated.View style={[styles.car, style]}>
      <Svg width={CAR.width} height={CAR.height} viewBox="0 0 38 22">
        <Rect width={38} height={22} rx={8} fill={valley.achiote} />
        <Path d="M10 4h5v14h-5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3ZM23 4h4a5 5 0 0 1 5 5v4a5 5 0 0 1-5 5h-4Z" fill="#FFFFFF" />
      </Svg>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  car: { position: 'absolute', left: 0, top: 0, width: CAR.width, height: CAR.height },
});
