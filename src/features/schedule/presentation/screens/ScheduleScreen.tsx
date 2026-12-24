import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StatusBar, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../../../../navigation/types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { LoadError } from '../../../../components/LoadError';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { MAX_SCALE_CONTROL, Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { globalStyles } from '../../../../config/globalStyles';
import { tick } from '../../../../core/utils/haptics';
import { ValleyBand } from '../../../home/valley/ValleyBand';
import { classStops, dayRange, hourOf } from '../../../home/valley/valley-scene';
import { ClassSession, DAY_LABELS, DAY_SHORT_LABELS, DayOfWeek } from '../../domain/entities/class-session.entity';
import { REMINDER_MINUTES_BEFORE } from '../../utils/class-reminders';
import { formatLength, freeBefore } from '../../utils/day-plots';
import { classStatus, classesForDay, isoDay, toMinutes, weekDate } from '../../utils/schedule.utils';
import { ClassFormModal } from '../components/ClassFormModal';
import { ClassPlot } from '../components/ClassPlot';
import { AcademicDateRow } from '../components/AcademicDateRow';
import { useAcademicDatesStore } from '../store/academic-dates.store';
import { currentAndNext, dayKey, dayOff } from '../../utils/academic-dates';
import { useScheduleStore } from '../store/schedule.store';

const DAYS: DayOfWeek[] = [1, 2, 3, 4, 5, 6];
const NOON = 12;
/** Colors that fit under a day's number. */
const MAX_MARKS = 4;
/** Academic dates shown here; the rest are one tap away. */
const MAX_DATES = 3;

/** The week, one day at a time: its classes on the sun's path, and below as plots as tall as they are long. */
export const ScheduleScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const insets = useSafeAreaInsets();
  const { classes, isLoading, hasLoaded, error, fetchSchedule, saveClass, removeClass } = useScheduleStore();

  const { dates, fetchDates } = useAcademicDatesStore();

  const [now, setNow] = useState(() => new Date());
  const today = isoDay(now);
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(today === 7 ? 1 : today);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ClassSession | null>(null);

  useEffect(() => {
    if (!hasLoaded) {fetchSchedule();}
  }, [hasLoaded, fetchSchedule]);

  useEffect(() => { fetchDates(); }, [fetchDates]);

  useFocusEffect(
    useCallback(() => {
      setNow(new Date());
      const timer = setInterval(() => setNow(new Date()), 30_000);
      return () => clearInterval(timer);
    }, []),
  );

  const isToday = selectedDay === today;
  const dayClasses = useMemo(() => classesForDay(classes, selectedDay), [classes, selectedDay]);
  const range = useMemo(() => dayRange(dayClasses), [dayClasses]);
  const stops = useMemo(() => classStops(dayClasses), [dayClasses]);
  const free = useMemo(() => freeBefore(dayClasses), [dayClasses]);

  const first = dayClasses[0] ? toMinutes(dayClasses[0].startTime) / 60 : null;
  const pending = dayClasses.find(c => classStatus(c, now) !== 'done');
  // Today, the real sun. Another day, the sun has yet to rise to its first class.
  const hour = isToday ? hourOf(now) : first !== null ? range.start : NOON;
  const target = isToday ? (pending ? toMinutes(pending.startTime) / 60 : null) : first;

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (session: ClassSession) => {
    setEditing(session);
    setFormOpen(true);
  };

  const dayName = DAY_LABELS[selectedDay];
  const off = dayOff(dates, dayKey(weekDate(selectedDay, now)));
  const upcoming = currentAndNext(dates, dayKey(now)).slice(0, MAX_DATES);
  const failed = !!error && classes.length === 0;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader title="Mi horario" onBack={() => navigation.goBack()} />

      <ScrollView
        contentContainerStyle={{ paddingBottom: globalStyles.getBottomSafeArea(insets) + 16 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isLoading && hasLoaded} onRefresh={fetchSchedule} tintColor={valley.selva} colors={[valley.selva]} />}>
        <ValleyBand top={162} bottom={356} hour={hour} stops={stops} range={range} target={target} />

        <View style={styles.days}>
          {DAYS.map(day => {
            const own = classesForDay(classes, day);
            const active = day === selectedDay;
            return (
              <TouchableOpacity
                key={day}
                style={[styles.day, active && styles.dayActive]}
                onPress={() => { tick(); setSelectedDay(day); }}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${DAY_LABELS[day]} ${weekDate(day, now).getDate()}${day === today ? ', hoy' : ''}, ${own.length === 0 ? 'sin clases' : own.length === 1 ? '1 clase' : `${own.length} clases`}`}>
                <Text style={[styles.dayText, active && styles.dayTextActive]} maxFontSizeMultiplier={MAX_SCALE_CONTROL}>
                  {day === today ? 'Hoy' : DAY_SHORT_LABELS[day]}
                </Text>
                <Text style={[styles.dayNumber, active && styles.dayTextActive]} maxFontSizeMultiplier={MAX_SCALE_CONTROL}>
                  {weekDate(day, now).getDate()}
                </Text>
                <View style={styles.marks}>
                  {own.slice(0, MAX_MARKS).map(c => (
                    <View key={c.id} style={[styles.mark, { backgroundColor: c.color }, active && styles.markActive]} />
                  ))}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.list}>
          {off ? (
            <View style={styles.off}>
              <MaterialCommunityIcons name="beach" size={24} color={valley.tinta} />
              <Text style={styles.offText}>{off.title}. Según el calendario de la ESPE, este día no hay clases.</Text>
            </View>
          ) : null}
          {!hasLoaded && classes.length === 0 ? (
            <ActivityIndicator style={styles.loading} size="large" color={valley.selva} />
          ) : failed ? (
            <LoadError what="tu horario" onRetry={fetchSchedule} retrying={isLoading} />
          ) : dayClasses.length === 0 ? (
            <EmptyState
              icon="weather-sunny"
              title={`Sin clases el ${dayName.toLowerCase()}`}
              text="Si tienes alguna, agrégala y te avisamos antes de que empiece."
              action={{ label: 'Agregar una clase', icon: 'plus', onPress: openNew }}
            />
          ) : (
            <>
              <View style={styles.heading}>
                <Text style={styles.title} accessibilityRole="header">
                  {dayName}, {dayClasses.length === 1 ? '1 clase' : `${dayClasses.length} clases`}
                </Text>
                <TouchableOpacity
                  style={styles.add}
                  onPress={openNew}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Agregar clase">
                  <MaterialCommunityIcons name="plus" size={22} color={valley.tinta} />
                  <Text style={styles.addText} maxFontSizeMultiplier={MAX_SCALE_CONTROL}>Clase</Text>
                </TouchableOpacity>
              </View>
              {dayClasses.map((session, i) => (
                <React.Fragment key={session.id}>
                  {free[i] > 0 ? (
                    <View style={styles.free}>
                      <View>
                        {[0, 1, 2].map(dot => <View key={dot} style={styles.freeDot} />)}
                      </View>
                      <Text style={styles.freeText}>{formatLength(free[i])} libres</Text>
                    </View>
                  ) : null}
                  <ClassPlot
                    session={session}
                    status={isToday ? classStatus(session, now) : 'upcoming'}
                    now={now}
                    onPress={() => openEdit(session)}
                  />
                </React.Fragment>
              ))}
            </>
          )}

          {classes.length > 0 ? (
            <View style={styles.hint}>
              <MaterialCommunityIcons name="bell-ring-outline" size={20} color={valley.selva} />
              <Text style={styles.hintText}>Te avisamos {REMINDER_MINUTES_BEFORE} minutos antes de cada clase.</Text>
            </View>
          ) : null}

          {upcoming.length > 0 ? (
            <View style={styles.dates}>
              <View style={styles.heading}>
                <Text style={styles.title} accessibilityRole="header">Fechas de la U</Text>
                <TouchableOpacity style={styles.all} onPress={() => navigation.navigate('AcademicCalendar')} accessibilityRole="button">
                  <Text style={styles.allText}>Ver todas</Text>
                  <MaterialCommunityIcons name="chevron-right" size={20} color={valley.selva} />
                </TouchableOpacity>
              </View>
              {upcoming.map(date => <AcademicDateRow key={date.id} date={date} today={dayKey(now)} />)}
            </View>
          ) : null}
        </View>
      </ScrollView>

      <ClassFormModal
        visible={formOpen}
        initial={editing}
        defaultDay={selectedDay}
        existing={classes}
        onClose={() => setFormOpen(false)}
        onSave={saveClass}
        onDelete={removeClass}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: valley.papel },
  days: { flexDirection: 'row', gap: 6, paddingHorizontal: 20, marginTop: -22 },
  day: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 8,
    borderRadius: 4,
    borderTopRightRadius: 20,
    backgroundColor: '#FFFFFF',
  },
  dayActive: { backgroundColor: valley.selva },
  dayText: { fontSize: 14, fontWeight: '600', color: '#4C5A53' },
  dayNumber: { fontSize: 24, lineHeight: 27, fontWeight: '800', color: valley.tinta },
  dayTextActive: { color: '#FFFFFF' },
  marks: { flexDirection: 'row', gap: 3, height: 8, marginTop: 4 },
  mark: { width: 8, height: 8, borderRadius: 4 },
  markActive: { borderWidth: 1, borderColor: '#FFFFFF' },
  list: { paddingHorizontal: 20, paddingTop: 24 },
  loading: { paddingVertical: 60 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  title: { flex: 1, fontSize: 26, fontWeight: '800', color: valley.tinta, letterSpacing: -0.3 },
  free: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingLeft: 16 },
  freeDot: { width: 4, height: 4, borderRadius: 2, marginVertical: 4, backgroundColor: '#8FA097' },
  freeText: { fontSize: 15, fontWeight: '600', color: '#4C5A53' },
  off: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, marginBottom: 18, borderRadius: 4, borderTopRightRadius: 22, backgroundColor: valley.cielo },
  offText: { flex: 1, fontSize: 15, fontWeight: '600', color: valley.tinta },
  dates: { marginTop: 34 },
  all: { minHeight: 44, flexDirection: 'row', alignItems: 'center' },
  allText: { fontSize: 15, fontWeight: '600', color: valley.selva },
  hint: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18 },
  hintText: { flex: 1, fontSize: 15, color: '#33413A' },
  add: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 12,
    paddingRight: 18,
    borderRadius: 4,
    borderTopRightRadius: 22,
    backgroundColor: valley.maiz,
  },
  addText: { fontSize: 17, fontWeight: '700', color: valley.tinta },
});
