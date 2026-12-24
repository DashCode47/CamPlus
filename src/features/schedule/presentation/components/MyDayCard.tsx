import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../../../config/colors';
import { DAY_LABELS } from '../../domain/entities/class-session.entity';
import { useScheduleStore } from '../store/schedule.store';
import {
  classProgress,
  classStatus,
  formatIn,
  initials,
  isoDay,
  minutesLeft,
  nextClassAfterToday,
  summarizeDay,
} from '../../utils/schedule.utils';
import { Text } from '../../../../components/ui/Text';

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MAX_LATER = 2;

const WHITE_70 = 'rgba(255,255,255,0.72)';
const WHITE_12 = 'rgba(255,255,255,0.12)';

interface MyDayCardProps {
  onOpenSchedule: () => void;
  onOpenEvents?: () => void;
}

/**
 * Home's hero: what's on now (with progress), what's next, and the rest of the day.
 * Green "widget" style so it reads as the main thing on Home.
 */
export const MyDayCard: React.FC<MyDayCardProps> = ({ onOpenSchedule, onOpenEvents }) => {
  const { classes, hasLoaded, isLoading, error, fetchSchedule } = useScheduleStore();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!hasLoaded) {fetchSchedule();}
  }, [hasLoaded, fetchSchedule]);

  // Keep "ahora" / "en X min" fresh while Home is open.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const dateLabel = `${DAY_LABELS[isoDay(now)]} ${now.getDate()} ${MONTHS[now.getMonth()]}`;
  const summary = summarizeDay(classes, now);

  const shell = (children: React.ReactNode) => (
    <TouchableOpacity style={styles.card} activeOpacity={0.92} onPress={onOpenSchedule} accessible={false}>
      <View style={styles.decorCircle} pointerEvents="none" />
      <View style={styles.decorCircleSmall} pointerEvents="none" />
      <View style={styles.headerRow}>
        <Text style={styles.eyebrow}>MI DÍA · {dateLabel}</Text>
        <TouchableOpacity
          style={styles.headerLink}
          onPress={onOpenSchedule}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={classes.length ? 'Ver mi horario' : 'Armar mi horario'}>
          <Text style={styles.headerLinkText}>{classes.length ? 'Horario' : ''}</Text>
          <MaterialCommunityIcons name="chevron-right" size={18} color={WHITE_70} />
        </TouchableOpacity>
      </View>
      {children}
    </TouchableOpacity>
  );

  if (!hasLoaded) {
    return shell(<View style={styles.placeholder} />);
  }

  // 0) Could not load it: never say "you have no schedule" because of the connection.
  if (error && classes.length === 0) {
    return shell(
      <>
        <Text style={styles.heroTitle}>No pudimos cargar tu horario</Text>
        <Text style={styles.heroMeta}>Revisa tu conexión e intenta de nuevo.</Text>
        <TouchableOpacity style={styles.ctaButton} onPress={fetchSchedule} disabled={isLoading} accessibilityRole="button">
          <MaterialCommunityIcons name="refresh" size={18} color={colors.primary} />
          <Text style={styles.ctaText}>{isLoading ? 'Cargando…' : 'Reintentar'}</Text>
        </TouchableOpacity>
      </>
    );
  }

  // 1) No schedule yet: invite to set it up.
  if (classes.length === 0) {
    return shell(
      <>
        <View style={styles.emptyRow}>
          <View style={styles.emptyIcon}>
            <MaterialCommunityIcons name="calendar-plus" size={26} color={colors.accent} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.heroTitle}>Arma tu horario</Text>
            <Text style={[styles.heroMeta, styles.emptyMeta]}>Ve tu día de un vistazo y recibe un aviso 15 min antes de cada clase.</Text>
          </View>
        </View>
        <View style={styles.ctaButton}>
          <MaterialCommunityIcons name="plus" size={18} color={colors.primary} />
          <Text style={styles.ctaText}>Agregar mis clases</Text>
        </View>
      </>
    );
  }

  // 2) Nothing left today: celebrate and preview the next class day.
  if (summary.remaining === 0) {
    const doneToday = summary.today.length > 0;
    const upcoming = nextClassAfterToday(classes, now);
    const when = upcoming
      ? upcoming.daysAhead === 1
        ? 'Mañana'
        : DAY_LABELS[upcoming.session.dayOfWeek]
      : null;
    return shell(
      <>
        <View style={styles.statusPill}>
          <MaterialCommunityIcons name={doneToday ? 'check-circle' : 'weather-sunny'} size={13} color={colors.accent} />
          <Text style={styles.statusText}>{doneToday ? 'CLASES TERMINADAS' : 'DÍA LIBRE'}</Text>
        </View>
        <Text style={styles.heroTitle}>{doneToday ? '¡Listo por hoy!' : 'Hoy no tienes clases'}</Text>
        {upcoming && (
          <View style={styles.laterBox}>
            <Text style={styles.laterLabel}>{when?.toUpperCase()}</Text>
            <View style={styles.laterRow}>
              <View style={[styles.laterBar, { backgroundColor: upcoming.session.color }]} />
              <Text style={styles.laterTime}>{upcoming.session.startTime}</Text>
              <Text style={styles.laterSubject} numberOfLines={1}>{upcoming.session.subject}</Text>
              {upcoming.session.classroom ? (
                <Text style={styles.laterRoom} numberOfLines={1}>{upcoming.session.classroom}</Text>
              ) : null}
            </View>
          </View>
        )}
        {onOpenEvents && (
          <TouchableOpacity style={styles.ghostButton} onPress={onOpenEvents} hitSlop={8} accessibilityRole="button">
            <MaterialCommunityIcons name="party-popper" size={16} color={colors.white} />
            <Text style={styles.ghostText}>Ver planes para hoy</Text>
          </TouchableOpacity>
        )}
      </>
    );
  }

  // 3) A class is on now, or the next one is coming.
  const isNow = !!summary.current;
  const highlight = summary.current ?? summary.next!;
  const later = summary.today
    .filter(c => classStatus(c, now) === 'upcoming' && c.id !== highlight.id)
    .slice(0, MAX_LATER);
  const progress = isNow ? classProgress(highlight, now) : 0;

  return shell(
    <>
      <View style={styles.statusPill}>
        <View style={[styles.liveDot, !isNow && styles.liveDotNext]} />
        <Text style={styles.statusText}>
          {isNow ? 'EN CLASE' : `SIGUIENTE · ${formatIn(summary.minutesToNext ?? 0).toUpperCase()}`}
        </Text>
      </View>

      <Text style={styles.heroTitle} numberOfLines={2}>{highlight.subject}</Text>
      {highlight.classroom || highlight.teacher ? (
        <View style={styles.metaRow}>
          {highlight.classroom ? (
            <View style={styles.metaItem}>
              <MaterialCommunityIcons name="map-marker-outline" size={15} color={WHITE_70} />
              <Text style={styles.heroMeta} numberOfLines={1}>{highlight.classroom}</Text>
            </View>
          ) : null}
          {highlight.teacher ? (
            <View style={[styles.metaItem, styles.metaItemShrink]}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials(highlight.teacher) || '?'}</Text>
              </View>
              <Text style={styles.heroMeta} numberOfLines={1}>{highlight.teacher}</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {isNow ? (
        <View style={styles.progressBlock}>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` }]} />
          </View>
          <View style={styles.progressLabels}>
            <Text style={styles.progressTime}>{highlight.startTime}</Text>
            <Text style={styles.progressLeft}>Quedan {minutesLeft(highlight, now)} min</Text>
            <Text style={styles.progressTime}>{highlight.endTime}</Text>
          </View>
        </View>
      ) : (
        <View style={styles.timeChip}>
          <MaterialCommunityIcons name="clock-outline" size={14} color={colors.white} />
          <Text style={styles.timeChipText}>{highlight.startTime} – {highlight.endTime}</Text>
        </View>
      )}

      {later.length > 0 && (
        <View style={styles.laterBox}>
          <Text style={styles.laterLabel}>DESPUÉS</Text>
          {later.map(s => (
            <View key={s.id} style={styles.laterRow}>
              <View style={[styles.laterBar, { backgroundColor: s.color }]} />
              <Text style={styles.laterTime}>{s.startTime}</Text>
              <Text style={styles.laterSubject} numberOfLines={1}>{s.subject}</Text>
              {s.classroom ? <Text style={styles.laterRoom} numberOfLines={1}>{s.classroom}</Text> : null}
            </View>
          ))}
        </View>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: {
    marginHorizontal: 20,
    marginBottom: 24,
    backgroundColor: colors.primary,
    borderRadius: 24,
    padding: 18,
    overflow: 'hidden',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 6,
  },
  decorCircle: {
    position: 'absolute',
    top: -60,
    right: -50,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(247,182,52,0.14)',
  },
  decorCircleSmall: {
    position: 'absolute',
    bottom: -40,
    left: -30,
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  placeholder: { height: 96 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  eyebrow: { flexShrink: 1, fontSize: 12, fontWeight: '700', color: WHITE_70, letterSpacing: 0.8 },
  headerLink: { flexDirection: 'row', alignItems: 'center' },
  headerLinkText: { fontSize: 13, fontWeight: '600', color: WHITE_70 },

  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: WHITE_12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 10,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.greenLight },
  liveDotNext: { backgroundColor: colors.accent },
  statusText: { fontSize: 11, fontWeight: '800', color: colors.white, letterSpacing: 0.6 },

  heroTitle: { fontSize: 24, fontWeight: '800', color: colors.white },
  heroMeta: { fontSize: 14, color: WHITE_70, flexShrink: 1 },
  emptyMeta: { marginTop: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 8 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaItemShrink: { flexShrink: 1 },
  avatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontSize: 10, fontWeight: '800', color: colors.primaryDark },

  progressBlock: { marginTop: 16 },
  progressTrack: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.18)', overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4, backgroundColor: colors.accent },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  progressTime: { fontSize: 12, color: WHITE_70, fontWeight: '600' },
  progressLeft: { fontSize: 12, color: colors.white, fontWeight: '700' },

  timeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: WHITE_12,
  },
  timeChipText: { fontSize: 14, fontWeight: '700', color: colors.white },

  laterBox: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.25)',
    gap: 8,
  },
  laterLabel: { fontSize: 11, fontWeight: '800', color: WHITE_70, letterSpacing: 0.8 },
  laterRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  laterBar: { width: 4, height: 18, borderRadius: 2 },
  laterTime: { fontSize: 14, fontWeight: '700', color: colors.white, minWidth: 46 },
  laterSubject: { flex: 1, fontSize: 14, color: colors.white },
  laterRoom: { fontSize: 12, color: WHITE_70, maxWidth: 90 },

  emptyRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: WHITE_12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 16,
    backgroundColor: colors.white,
    borderRadius: 14,
    paddingVertical: 12,
  },
  ctaText: { fontSize: 15, fontWeight: '700', color: colors.primary },
  ghostButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 16,
    borderRadius: 14,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  ghostText: { fontSize: 14, fontWeight: '700', color: colors.white },
});
