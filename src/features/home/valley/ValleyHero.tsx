import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, StyleSheet, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { SharedValue, runOnJS, useAnimatedReaction, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { MAX_SCALE_CONTROL, Text } from '../../../components/ui/Text';
import { valley } from '../../../config/colors';
import { tick } from '../../../core/utils/haptics';
import { useScheduleStore } from '../../schedule/presentation/store/schedule.store';
import { summarizeDay } from '../../schedule/utils/schedule.utils';
import { Hummingbird } from './Hummingbird';
import { ValleyScene } from './ValleyScene';
import {
  SCENE_HEIGHT,
  SCENE_WIDTH,
  SUNSET,
  TEXT_LIMIT,
  classStops,
  dayRange,
  hourAtX,
  hourOf,
  inkAt,
  valleyCopy,
} from './valley-scene';

interface Props {
  topInset: number;
  scrollY: SharedValue<number>;
  /** Hour being shown (it changes while the sun is dragged). */
  onHourChange: (hour: number) => void;
  name: string;
  avatarUrl?: string | null;
  onOpenProfile: () => void;
  onOpenSchedule: () => void;
  onOpenPlans: () => void;
}

const greeting = (hour: number) => (hour < 5 || hour >= 19 ? 'Buenas noches' : hour < 12 ? 'Buenos días' : 'Buenas tardes');
const clock = (hour: number) => `${Math.floor(hour)}:${String(Math.floor((hour % 1) * 60)).padStart(2, '0')}`;
/** Long subjects get smaller letters, so the time that follows is never cut off. */
const titleSize = (title: string) => {
  const size = title.length <= 34 ? 38 : title.length <= 48 ? 31 : 26;
  return { fontSize: size, lineHeight: size };
};
/** Dragging shows the day in steps of five minutes. */
const STEP = 1 / 12;

/**
 * Inicio's hero: the valley at the real time of day. Today's classes are stops on
 * the sun's path; dragging sideways moves the sun to look at the rest of the day.
 */
export const ValleyHero: React.FC<Props> = ({
  topInset, scrollY, onHourChange, name, avatarUrl, onOpenProfile, onOpenSchedule, onOpenPlans,
}) => {
  const { width } = useWindowDimensions();
  const scale = width / SCENE_WIDTH;
  const reduced = useReducedMotion();
  const { classes, hasLoaded, isLoading, error, fetchSchedule } = useScheduleStore();

  const [now, setNow] = useState(() => new Date());
  const [dragged, setDragged] = useState<number | null>(null);
  const [away, setAway] = useState(false);
  const [textBottom, setTextBottom] = useState(0);

  useEffect(() => {
    if (!hasLoaded) {fetchSchedule();}
  }, [hasLoaded, fetchSchedule]);

  useFocusEffect(
    useCallback(() => {
      setNow(new Date());
      const timer = setInterval(() => setNow(new Date()), 30_000);
      return () => clearInterval(timer);
    }, []),
  );

  const realHour = hourOf(now);
  const shownHour = dragged ?? realHour;
  const shownDate = useMemo(() => {
    if (dragged === null) {return now;}
    const d = new Date(now);
    d.setHours(Math.floor(dragged), Math.round((dragged % 1) * 60), 0, 0);
    return d;
  }, [dragged, now]);

  const today = useMemo(() => summarizeDay(classes, now).today, [classes, now]);
  const range = useMemo(() => dayRange(today), [today]);
  const stops = useMemo(() => classStops(today), [today]);
  const copy = valleyCopy(classes, shownDate, { hasLoaded, failed: !!error, loading: isLoading });
  const ink = inkAt(shownHour);

  useEffect(() => onHourChange(shownHour), [shownHour, onHourChange]);

  // On opening, the sun rises to where it is now.
  const hour = useSharedValue(reduced ? realHour : Math.max(0, realHour - 1.6));
  useEffect(() => {
    if (dragged !== null) {return;}
    hour.value = reduced ? realHour : withTiming(realHour, { duration: 1500 });
  }, [realHour, dragged, reduced, hour]);

  const lastStep = useRef<number | null>(null);
  const onDrag = useCallback((next: number) => {
    const step = Math.round(next / STEP) * STEP;
    const previous = lastStep.current;
    if (previous === step) {return;}
    if (previous !== null && stops.some(s => (s.hour > Math.min(previous, step)) && (s.hour <= Math.max(previous, step)))) {
      tick();
    }
    lastStep.current = step;
    setDragged(step);
  }, [stops]);
  const onDrop = useCallback(() => {
    lastStep.current = null;
    setDragged(null);
  }, []);

  const pan = useMemo(() => Gesture.Pan()
    .activeOffsetX([-10, 10])
    .failOffsetY([-12, 12])
    .onUpdate(e => {
      const next = hourAtX(e.x / scale, range.start, range.end);
      hour.value = withSpring(next, { damping: 20, stiffness: 180 });
      runOnJS(onDrag)(next);
    })
    .onFinalize((_, success) => {
      if (success) {runOnJS(onDrop)();}
    }), [scale, range, hour, onDrag, onDrop]);

  const birdLine = 300 * scale;
  useAnimatedReaction(
    () => scrollY.value > birdLine,
    (gone, before) => {
      if (gone !== before) {runOnJS(setAway)(gone);}
    },
  );

  // Large text or a long subject pushes the valley down instead of covering the sun's path.
  const offsetTop = Math.max(0, textBottom - TEXT_LIMIT * scale);
  const place = (x: number, y: number) => ({ x: x * scale, y: y * scale + offsetTop });

  const targetStop = stops.find(s => s.hour === copy.target);
  const asleep = copy.resting || shownHour > Math.max(SUNSET, range.end) || shownHour < 5;
  const bird = asleep ? place(250, 360) : place(170, 292);

  const act = copy.action === 'plans' ? onOpenPlans : copy.action === 'retry' ? fetchSchedule : onOpenSchedule;

  return (
    <GestureDetector gesture={pan}>
      <View style={{ height: SCENE_HEIGHT * scale + offsetTop }}>
        <View style={styles.scene}>
          <ValleyScene
            width={width}
            offsetTop={offsetTop}
            hour={hour}
            scrollY={scrollY}
            stops={stops}
            range={range}
            shownHour={shownHour}
            target={copy.target}
            ink={ink}
          />
        </View>

        {stops.map(s => s.label && shownHour <= range.end + 0.3 ? (
          <Text
            key={s.id}
            allowFontScaling={false}
            accessible={false}
            style={[
              styles.stopTime,
              { left: s.label.x * scale - 30, top: s.label.y * scale + offsetTop - 9, color: ink },
            ]}>
            {s.time}
          </Text>
        ) : null)}

        <Hummingbird size={104 * scale} x={bird.x} y={bird.y} flip={!asleep && !!targetStop && targetStop.x > 176} resting={asleep} paused={away} />

        <View
          style={[styles.text, { paddingTop: topInset + 8 }]}
          pointerEvents="box-none"
          onLayout={e => setTextBottom(e.nativeEvent.layout.height)}>
          <View style={styles.topRow}>
            <Text style={[styles.greeting, { color: ink }]} numberOfLines={1}>
              {dragged !== null ? `A las ${clock(shownHour)}` : `${greeting(realHour)}, ${name}`}
            </Text>
            {/* Always here: the yellow button stops leading to the schedule once classes are over. */}
            <TouchableOpacity
              style={styles.schedule}
              accessibilityRole="button"
              accessibilityLabel="Mi horario"
              onPress={onOpenSchedule}
              hitSlop={{ top: 6, bottom: 6, left: 6 }}>
              <MaterialCommunityIcons name="calendar-clock" size={24} color={valley.selva} />
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Mi perfil" onPress={onOpenProfile} hitSlop={6}>
              {avatarUrl ? (
                <Image source={{ uri: avatarUrl }} style={styles.avatar} />
              ) : (
                <View style={[styles.avatar, styles.avatarEmpty]}>
                  <MaterialCommunityIcons name="account" size={24} color={valley.selva} />
                </View>
              )}
            </TouchableOpacity>
          </View>
          <Text
            style={[styles.title, titleSize(copy.title), { color: ink }]}
            numberOfLines={3}
            accessibilityRole="header">
            {copy.title}
          </Text>
          {copy.detail ? <Text style={[styles.detail, { color: ink }]} numberOfLines={2}>{copy.detail}</Text> : null}
        </View>

        <TouchableOpacity
          style={styles.action}
          activeOpacity={0.85}
          onPress={act}
          disabled={copy.action === 'retry' && isLoading}
          accessibilityRole="button"
          accessibilityLabel={copy.actionLabel}>
          <Text style={styles.actionText} maxFontSizeMultiplier={MAX_SCALE_CONTROL}>{copy.actionLabel}</Text>
          <MaterialCommunityIcons name="arrow-right" size={20} color={valley.tinta} />
        </TouchableOpacity>
      </View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  scene: { ...StyleSheet.absoluteFillObject },
  stopTime: { position: 'absolute', width: 60, textAlign: 'center', fontSize: 13, fontWeight: '700' },
  text: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 22 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  greeting: { flex: 1, fontSize: 16, fontWeight: '600' },
  schedule: {
    width: 46,
    height: 46,
    borderRadius: 6,
    borderTopLeftRadius: 23,
    backgroundColor: valley.papel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: { width: 46, height: 46, borderRadius: 23, borderBottomRightRadius: 6 },
  avatarEmpty: { backgroundColor: valley.papel, alignItems: 'center', justifyContent: 'center' },
  title: { fontWeight: '800', letterSpacing: -0.6, marginTop: 6 },
  detail: { fontSize: 16, fontWeight: '600', marginTop: 4 },
  action: {
    position: 'absolute',
    left: 22,
    bottom: 18,
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    backgroundColor: valley.maiz,
    borderRadius: 6,
    borderTopRightRadius: 23,
  },
  actionText: { fontSize: 16, fontWeight: '700', color: valley.tinta },
});
