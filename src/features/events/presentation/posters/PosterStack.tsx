import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { tick } from '../../../../core/utils/haptics';
import { Event } from '../../domain/entities/event.entity';
import { EventPoster } from './EventPoster';

/** The title band, until the posters are measured. */
const BAND_HEIGHT = 112;
/** The tilted posters stick out from under the first one. */
const TILT_SPACE = 38;
const TILT = [0, 2.6, -2.2];
const THROW_DISTANCE = 90;
const THROW_SPEED = 650;
const SPRING = { damping: 17, stiffness: 150 };

interface CardProps {
  /** 0 is on top. */
  depth: number;
  alone: boolean;
  throwRequest: number;
  onThrown: () => void;
  children: React.ReactNode;
}

const StackCard: React.FC<CardProps> = ({ depth, alone, throwRequest, onThrown, children }) => {
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const level = useSharedValue(depth);

  useEffect(() => {
    x.value = 0;
    y.value = 0;
    level.value = reduced ? depth : withSpring(depth, SPRING);
  }, [depth, reduced, level, x, y]);

  // The button under the stack throws the poster too.
  useEffect(() => {
    if (!throwRequest) {return;}
    x.value = withTiming(-width * 1.2, { duration: reduced ? 0 : 260 }, done => {
      if (done) {runOnJS(onThrown)();}
    });
  }, [throwRequest, width, reduced, onThrown, x]);

  const pan = useMemo(() => Gesture.Pan()
    .enabled(depth === 0 && !alone)
    .activeOffsetX([-10, 10])
    .failOffsetY([-14, 14])
    .onUpdate(e => {
      x.value = e.translationX;
      y.value = e.translationY * 0.4;
    })
    .onEnd(e => {
      if (Math.abs(e.translationX) > THROW_DISTANCE || Math.abs(e.velocityX) > THROW_SPEED) {
        const side = Math.sign(Math.abs(e.translationX) > THROW_DISTANCE ? e.translationX : e.velocityX);
        x.value = withTiming(side * width * 1.2, { duration: 220 }, done => {
          if (done) {runOnJS(onThrown)();}
        });
      } else {
        x.value = withSpring(0, SPRING);
        y.value = withSpring(0, SPRING);
      }
    }), [depth, alone, width, onThrown, x, y]);

  const style = useAnimatedStyle(() => {
    const under = Math.min(2, Math.max(0, level.value));
    const low = Math.floor(under);
    const tilt = TILT[low] + (TILT[Math.min(2, low + 1)] - TILT[low]) * (under - low);
    return {
      transform: [
        { translateX: x.value + under * 6 },
        { translateY: y.value + under * 8 },
        { rotate: `${tilt + x.value / 22}deg` },
      ],
    };
  });

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[styles.card, { zIndex: 10 - depth, elevation: 10 - depth }, style]}
        accessibilityElementsHidden={depth > 0}
        importantForAccessibility={depth > 0 ? 'no-hide-descendants' : 'auto'}>
        {children}
      </Animated.View>
    </GestureDetector>
  );
};

interface Props {
  events: Event[];
  details: (event: Event) => string;
  onOpen: (eventId: string) => void;
}

/** Upcoming events as a pile of posters: throw one aside to see the next, tap to open it. */
export const PosterStack: React.FC<Props> = ({ events, details, onOpen }) => {
  const window = useWindowDimensions();
  const width = Math.min(310, window.width - 84);
  const [top, setTop] = useState(0);
  const [throwRequest, setThrowRequest] = useState(0);
  // Grows with the text size, so it can't be a fixed number.
  const [height, setHeight] = useState(width + BAND_HEIGHT);
  const total = events.length;
  const current = total ? top % total : 0;

  const onThrown = useCallback(() => {
    tick();
    setThrowRequest(0);
    setTop(t => t + 1);
  }, []);

  if (!total) {return null;}
  return (
    <View>
      <View style={[styles.stack, { height: height + TILT_SPACE }]}>
        {events.map((event, i) => {
          const depth = (i - current + total) % total;
          if (depth > 2) {return null;}
          return (
            <StackCard
              key={event.id}
              depth={depth}
              alone={total === 1}
              throwRequest={depth === 0 ? throwRequest : 0}
              onThrown={onThrown}>
              <Pressable
                onLayout={e => {
                  const measured = e.nativeEvent.layout.height;
                  setHeight(h => Math.max(h, measured));
                }}
                onPress={() => onOpen(event.id)}
                accessibilityRole="button"
                accessibilityLabel={`${event.title}, ${new Date(event.startTime).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}, ${details(event)}`}>
                <EventPoster event={event} details={details(event)} width={width} />
              </Pressable>
            </StackCard>
          );
        })}
      </View>
      {total > 1 ? (
        <View style={styles.footer}>
          <Text style={styles.count}>{current + 1} de {total}</Text>
          <TouchableOpacity
            style={styles.next}
            onPress={() => setThrowRequest(Date.now())}
            disabled={throwRequest !== 0}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Siguiente cartel">
            <Text style={styles.nextText}>Siguiente</Text>
            <MaterialCommunityIcons name="arrow-right" size={18} color={valley.selva} />
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { alignItems: 'center' },
  card: {
    position: 'absolute',
    top: 10,
    shadowColor: valley.tinta,
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
  },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 42 },
  count: { fontSize: 14, fontWeight: '600', color: '#4C5A53' },
  next: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 36 },
  nextText: { fontSize: 15, fontWeight: '700', color: valley.selva },
});
