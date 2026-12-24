import React, { useCallback, useState } from 'react';
import { ScrollView, StatusBar, StyleSheet, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  runOnUI,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { HorizontalIcon } from '../../../../assets/svg/HorizontalIcon';
import { MAX_SCALE_CONTROL, Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { tick } from '../../../../core/utils/haptics';
import { Hummingbird } from '../../../home/valley/Hummingbird';
import { ValleyScene } from '../../../home/valley/ValleyScene';
import { DAY_START, INK_LIGHT, SCENE_HEIGHT, SCENE_WIDTH, SUNSET, classStops, inkAt } from '../../../home/valley/valley-scene';
import { ClassSession } from '../../../schedule/domain/entities/class-session.entity';
import { OnboardingStep } from '../../domain/entities/onboarding_step.entity';
import { OnboardingPreview } from '../components/OnboardingPreview';
import { useOnboardingStore } from '../store/onboarding.store';

/** `hour` is the light of the valley, `bird` where the hummingbird waits (scene points). */
const STEPS: (OnboardingStep & { hour: number; bird: { x: number; y: number } })[] = [
  {
    id: 1,
    title: 'Tu día, de un vistazo',
    description: 'Carga tu horario y mira qué clase sigue, en qué aula y cuánto falta. Te avisamos 15 minutos antes.',
    preview: 'schedule',
    hour: 8,
    bird: { x: 170, y: 292 },
  },
  {
    id: 2,
    title: 'Arma un plan en segundos',
    description: 'Fútbol, estudio o un café: propón la hora y el lugar, y otros estudiantes se unen.',
    preview: 'plans',
    hour: 16.8,
    bird: { x: 96, y: 372 },
  },
  {
    id: 3,
    title: 'Confiesa sin dar tu nombre',
    description: 'Cuenta lo que pasa en el campus, reacciona y comenta. Los demás no ven quién lo escribió.',
    preview: 'confessions',
    hour: 21,
    bird: { x: 250, y: 360 },
  },
];
const LAST = STEPS.length - 1;
const HOURS = STEPS.map(s => s.hour);
const RANGE = { start: DAY_START, end: SUNSET };
const NEXT_CLASS = 9.25;

const sample = (id: string, startTime: string, endTime: string) => ({ id, startTime, endTime }) as ClassSession;
const STOPS = classStops([sample('a', '07:00', '09:00'), sample('b', '09:15', '11:15'), sample('c', '13:30', '15:30')]);

/** Three things CamPlus does, along one day in the valley: sliding moves the sun from morning to night. */
export const OnboardingScreen = () => {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const { completeOnboarding } = useOnboardingStore();
  const [step, setStep] = useState(0);

  const scale = width / SCENE_WIDTH;
  const offsetTop = Math.max(0, height - SCENE_HEIGHT * scale);
  const pager = useAnimatedRef<Animated.ScrollView>();
  const scrollX = useSharedValue(0);
  const still = useSharedValue(0);
  const hour = useDerivedValue(() =>
    interpolate(scrollX.value, [0, width, width * 2], HOURS, Extrapolation.CLAMP));
  const stopsOpacity = useDerivedValue(() =>
    interpolate(scrollX.value, [0, width * 0.4], [1, 0], Extrapolation.CLAMP));
  const labels = useAnimatedStyle(() => ({ opacity: stopsOpacity.value }));

  const onScroll = useAnimatedScrollHandler(e => { scrollX.value = e.contentOffset.x; });
  const changeStep = useCallback((next: number) => setStep(Math.min(LAST, Math.max(0, next))), []);
  useAnimatedReaction(
    () => Math.round(scrollX.value / width),
    (now, before) => {
      if (now !== before) {runOnJS(changeStep)(now);}
    },
    [width],
  );

  // RootNavigator goes on to the sign-in once this is saved.
  const finish = () => { completeOnboarding(); };
  const next = () => {
    tick();
    if (step === LAST) {
      finish();
      return;
    }
    const x = (step + 1) * width;
    const animated = !reduced;
    runOnUI(() => {
      'worklet';
      scrollTo(pager, x, 0, animated);
    })();
  };

  const ink = inkAt(STEPS[step].hour);
  const bird = STEPS[step].bird;

  return (
    <View style={styles.container}>
      <StatusBar barStyle={ink === INK_LIGHT ? 'light-content' : 'dark-content'} />
      <View style={StyleSheet.absoluteFill}>
        <ValleyScene
          width={width}
          offsetTop={offsetTop}
          hour={hour}
          scrollY={still}
          stops={STOPS}
          range={RANGE}
          shownHour={STEPS[0].hour}
          target={NEXT_CLASS}
          ink={inkAt(STEPS[0].hour)}
          stopsOpacity={stopsOpacity}
        />
      </View>
      <Animated.View style={[StyleSheet.absoluteFill, labels]} pointerEvents="none">
        {STOPS.map(s => s.label ? (
          <Text
            key={s.id}
            allowFontScaling={false}
            accessible={false}
            style={[styles.stopTime, { left: s.label.x * scale - 30, top: s.label.y * scale + offsetTop - 9 }]}>
            {s.time}
          </Text>
        ) : null)}
      </Animated.View>
      <Hummingbird size={104 * scale} x={bird.x * scale} y={bird.y * scale + offsetTop} flip={false} resting={step === LAST} paused={false} />

      <Animated.ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        style={StyleSheet.absoluteFill}>
        {STEPS.map((s, i) => {
          const color = inkAt(s.hour);
          return (
            <ScrollView
              key={s.id}
              style={{ width }}
              contentContainerStyle={{ paddingTop: insets.top + 68, paddingHorizontal: 22, paddingBottom: insets.bottom + 100 }}
              showsVerticalScrollIndicator={false}
              alwaysBounceVertical={false}
              accessibilityElementsHidden={i !== step}
              importantForAccessibility={i === step ? 'auto' : 'no-hide-descendants'}>
              <Text style={[styles.title, { color }]} accessibilityRole="header">{s.title}</Text>
              <Text style={[styles.description, { color }]}>{s.description}</Text>
              <View style={styles.preview}><OnboardingPreview kind={s.preview} compact={height < 760} /></View>
            </ScrollView>
          );
        })}
      </Animated.ScrollView>

      <View style={[styles.top, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
        <HorizontalIcon width={124} height={25} color={ink} />
        {step < LAST ? (
          <TouchableOpacity style={styles.skip} onPress={finish} hitSlop={8} accessibilityRole="button">
            <Text style={[styles.skipText, { color: ink }]} maxFontSizeMultiplier={MAX_SCALE_CONTROL}>Saltar</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 14 }]} pointerEvents="box-none">
        <View style={styles.dots} accessible accessibilityLabel={`Página ${step + 1} de ${STEPS.length}`}>
          {STEPS.map((s, i) => <View key={s.id} style={[styles.dot, i === step && styles.dotOn]} />)}
        </View>
        <TouchableOpacity
          style={styles.next}
          onPress={next}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={step === LAST ? 'Empezar' : 'Siguiente'}>
          <Text style={styles.nextText} maxFontSizeMultiplier={MAX_SCALE_CONTROL}>{step === LAST ? 'Empezar' : 'Siguiente'}</Text>
          <MaterialCommunityIcons name="arrow-right" size={20} color={valley.tinta} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: valley.noche },
  stopTime: { position: 'absolute', width: 60, textAlign: 'center', fontSize: 13, fontWeight: '700', color: inkAt(8) },
  top: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  skip: { minHeight: 44, justifyContent: 'center' },
  skipText: { fontSize: 16, fontWeight: '700' },
  title: { fontSize: 40, lineHeight: 41, fontWeight: '800', letterSpacing: -0.8 },
  description: { fontSize: 17, lineHeight: 24, fontWeight: '500', marginTop: 10 },
  preview: { marginTop: 24 },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dots: { flexDirection: 'row', gap: 8, padding: 10, borderRadius: 4, backgroundColor: valley.noche },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.4)' },
  dotOn: { width: 26, backgroundColor: valley.maiz },
  next: {
    minHeight: 54,
    minWidth: 150,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 22,
    borderRadius: 6,
    borderTopRightRadius: 26,
    backgroundColor: valley.maiz,
  },
  nextText: { fontSize: 17, fontWeight: '700', color: valley.tinta },
});
