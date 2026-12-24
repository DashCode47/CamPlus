import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  StatusBar,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../../../config/colors';
import { globalStyles } from '../../../../config/globalStyles';
import { ClassSession, DAY_LABELS, DAY_SHORT_LABELS, DayOfWeek } from '../../domain/entities/class-session.entity';
import { useScheduleStore } from '../store/schedule.store';
import { ClassFormModal } from '../components/ClassFormModal';
import { classStatus, classesForDay, initials, isoDay, weekDate } from '../../utils/schedule.utils';
import { REMINDER_MINUTES_BEFORE } from '../../utils/class-reminders';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { Text } from '../../../../components/ui/Text';

const DAYS: DayOfWeek[] = [1, 2, 3, 4, 5, 6];

export const ScheduleScreen: React.FC = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { classes, isLoading, hasLoaded, error, fetchSchedule, saveClass, removeClass } = useScheduleStore();

  const today = isoDay(new Date());
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(today === 7 ? 1 : today);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ClassSession | null>(null);

  useEffect(() => {
    if (!hasLoaded) {fetchSchedule();}
  }, [hasLoaded, fetchSchedule]);

  const now = new Date();
  const dayClasses = classesForDay(classes, selectedDay);

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (session: ClassSession) => {
    setEditing(session);
    setFormOpen(true);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      <ScreenHeader title="Mi horario" onBack={() => navigation.goBack()} />

      <View style={styles.days}>
        {DAYS.map(day => {
          const count = classesForDay(classes, day).length;
          const active = day === selectedDay;
          const isToday = day === today;
          return (
            <TouchableOpacity
              key={day}
              style={[styles.day, isToday && !active && styles.dayToday, active && styles.dayActive]}
              onPress={() => setSelectedDay(day)}>
              <Text style={[styles.dayText, active && styles.dayTextActive]}>{DAY_SHORT_LABELS[day]}</Text>
              <Text style={[styles.dayNumber, active && styles.dayTextActive]}>{weekDate(day, now).getDate()}</Text>
              <View style={[styles.dayDot, !count && styles.dayDotHidden]} />
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={[styles.list, { paddingBottom: globalStyles.getBottomSafeArea(insets) + 90 }]}
        refreshControl={<RefreshControl refreshing={isLoading && hasLoaded} onRefresh={fetchSchedule} tintColor={colors.primary} />}>
        <Text style={styles.dayTitle}>
          {DAY_LABELS[selectedDay]}
          {selectedDay === today ? ' · hoy' : ''}
        </Text>

        {error && !classes.length ? (
          <Text style={styles.errorText}>No pudimos cargar tu horario. Desliza hacia abajo para reintentar.</Text>
        ) : null}

        {hasLoaded && dayClasses.length === 0 ? (
          <TouchableOpacity style={styles.empty} onPress={openNew} activeOpacity={0.85}>
            <MaterialCommunityIcons name="calendar-plus" size={36} color={colors.primary} />
            <Text style={styles.emptyTitle}>Sin clases el {DAY_LABELS[selectedDay].toLowerCase()}</Text>
            <Text style={styles.emptyText}>Toca para agregar una clase a este día.</Text>
          </TouchableOpacity>
        ) : null}

        {dayClasses.map(session => {
          const status = selectedDay === today ? classStatus(session, now) : 'upcoming';
          return (
            <TouchableOpacity
              key={session.id}
              style={[
                styles.classCard,
                { backgroundColor: `${session.color}14` },
                status === 'now' && [styles.classCardNow, { backgroundColor: `${session.color}26`, borderColor: session.color }],
                status === 'done' && styles.classCardDone,
              ]}
              activeOpacity={0.85}
              onPress={() => openEdit(session)}>
              <View style={[styles.colorBar, { backgroundColor: session.color }]} />
              <View style={styles.timeCol}>
                <Text style={styles.timeStart}>{session.startTime}</Text>
                <Text style={styles.timeEnd}>{session.endTime}</Text>
              </View>
              <View style={styles.flex}>
                <View style={styles.subjectRow}>
                  <Text style={styles.subject} numberOfLines={1}>{session.subject}</Text>
                  {status === 'now' ? (
                    <View style={[styles.nowPill, { backgroundColor: session.color }]}>
                      <Text style={styles.nowPillText}>AHORA</Text>
                    </View>
                  ) : null}
                </View>
                {session.classroom ? (
                  <View style={styles.meta}>
                    <MaterialCommunityIcons name="map-marker-outline" size={14} color={colors.textMuted} />
                    <Text style={styles.metaText}>{session.classroom}</Text>
                  </View>
                ) : null}
                {session.teacher ? (
                  <View style={styles.meta}>
                    <View style={[styles.avatar, { backgroundColor: session.color }]}>
                      <Text style={styles.avatarText}>{initials(session.teacher) || '?'}</Text>
                    </View>
                    <Text style={styles.metaText}>{session.teacher}</Text>
                  </View>
                ) : null}
              </View>
              <MaterialCommunityIcons name="pencil-outline" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          );
        })}

        {classes.length > 0 ? (
          <View style={styles.hint}>
            <MaterialCommunityIcons name="bell-ring-outline" size={16} color={colors.primary} />
            <Text style={styles.hintText}>Te avisamos {REMINDER_MINUTES_BEFORE} min antes de cada clase.</Text>
          </View>
        ) : null}
      </ScrollView>

      <TouchableOpacity
        style={[styles.fab, { bottom: globalStyles.getBottomSafeArea(insets) + 8 }]}
        onPress={openNew}
        accessibilityLabel="Agregar clase">
        <MaterialCommunityIcons name="plus" size={28} color={colors.white} />
      </TouchableOpacity>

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
  container: { flex: 1, backgroundColor: '#F5F7F6' },
  days: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 8 },
  flex: { flex: 1 },
  day: {
    flex: 1,
    marginHorizontal: 3,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  dayToday: { borderColor: colors.primary },
  dayNumber: { fontSize: 18, fontWeight: '800', color: colors.primaryDark, marginTop: 2 },
  dayActive: { backgroundColor: colors.primary },
  dayText: { fontSize: 12, fontWeight: '600', color: '#6B6F6C' },
  dayTextActive: { color: colors.white },
  dayDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.accent, marginTop: 4 },
  dayDotHidden: { opacity: 0 },
  list: { paddingHorizontal: 20, paddingTop: 8 },
  dayTitle: { fontSize: 18, fontWeight: '700', color: colors.primaryDark, marginBottom: 12 },
  errorText: { color: colors.error, marginBottom: 12 },
  empty: {
    alignItems: 'center',
    padding: 28,
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: `${colors.primary}66`,
    backgroundColor: `${colors.primary}08`,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: colors.primaryDark, marginTop: 8 },
  emptyText: { fontSize: 13, color: '#666', marginTop: 4 },
  classCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    padding: 16,
    paddingLeft: 20,
    marginBottom: 10,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  classCardNow: { borderWidth: 1.5 },
  classCardDone: { opacity: 0.5 },
  colorBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 5 },
  timeCol: { width: 48 },
  timeStart: { fontSize: 15, fontWeight: '700', color: colors.primaryDark },
  timeEnd: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  subjectRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  subject: { flexShrink: 1, fontSize: 16, fontWeight: '700', color: colors.primaryDark },
  nowPill: { backgroundColor: colors.primary, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  nowPillText: { color: colors.white, fontSize: 10, fontWeight: '800' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  metaText: { fontSize: 13, color: colors.textMuted },
  avatar: { width: 18, height: 18, borderRadius: 9, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 9, fontWeight: '800', color: colors.white },
  hint: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, paddingHorizontal: 4 },
  hintText: { fontSize: 12, color: '#666' },
  fab: {
    position: 'absolute',
    right: 24,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
});
