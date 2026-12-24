import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { ClassSession } from '../../domain/entities/class-session.entity';
import { formatLength, inkOn, plotHeight } from '../../utils/day-plots';
import { ClassStatus, classProgress, minutesLeft } from '../../utils/schedule.utils';

interface Props {
  session: ClassSession;
  status: ClassStatus;
  now: Date;
  onPress: () => void;
}

const clock = (time: string) => time.replace(/^0/, '');

/** A class as a plot of the valley: as tall as it is long, in the color the student gave it. */
export const ClassPlot: React.FC<Props> = ({ session, status, now, onPress }) => {
  const done = status === 'done';
  const ink = done ? '#33413A' : inkOn(session.color);
  const left = Math.max(1, minutesLeft(session, now));
  const state = status === 'now' ? `Ahora, ${left === 1 ? 'queda' : 'quedan'} ${formatLength(left)}` : status === 'done' ? 'Terminó' : null;
  const details = [session.classroom, session.teacher].filter(Boolean).join(', ');
  return (
    <TouchableOpacity
      style={[styles.plot, { minHeight: plotHeight(session), backgroundColor: session.color }, done && styles.done]}
      onPress={onPress}
      activeOpacity={0.88}
      accessibilityRole="button"
      accessibilityLabel={[session.subject, `${clock(session.startTime)} a ${clock(session.endTime)}`, details, state].filter(Boolean).join(', ')}
      accessibilityHint="Editar la clase">
      {done ? <View style={[styles.stripe, { backgroundColor: session.color }]} /> : null}
      <View style={styles.hours}>
        <Text style={[styles.start, { color: ink }]} numberOfLines={1} maxFontSizeMultiplier={1}>{clock(session.startTime)}</Text>
        <Text style={[styles.end, { color: ink }]}>{clock(session.endTime)}</Text>
      </View>
      <View style={styles.body}>
        <Text style={[styles.subject, { color: ink }]} numberOfLines={3}>{session.subject}</Text>
        {details ? <Text style={[styles.details, { color: ink }]} numberOfLines={2}>{details}</Text> : null}
        {state ? (
          <View style={[styles.state, done && styles.stateDone]}>
            <Text style={styles.stateText}>{state}</Text>
          </View>
        ) : null}
      </View>
      <MaterialCommunityIcons name="pencil-outline" size={20} color={ink} />
      {status === 'now' ? (
        <View style={styles.track}>
          <View style={[styles.progress, { width: `${classProgress(session, now) * 100}%` }]} />
        </View>
      ) : null}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  plot: {
    flexDirection: 'row',
    gap: 14,
    padding: 16,
    paddingBottom: 20,
    borderRadius: 4,
    borderTopRightRadius: 40,
    paddingRight: 20,
    overflow: 'hidden',
  },
  // Harvested: only a stripe of its color is left.
  done: { backgroundColor: '#FFFFFF' },
  stripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 6 },
  hours: { width: 78, justifyContent: 'space-between' },
  start: { fontSize: 29, lineHeight: 31, fontWeight: '800', letterSpacing: -1 },
  end: { fontSize: 15, fontWeight: '600' },
  body: { flex: 1, minWidth: 0 },
  subject: { fontSize: 22, lineHeight: 24, fontWeight: '800' },
  details: { fontSize: 15, lineHeight: 20, fontWeight: '600', marginTop: 4 },
  state: { alignSelf: 'flex-start', marginTop: 10, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 4, backgroundColor: '#FFFFFF' },
  stateDone: { backgroundColor: valley.papel },
  stateText: { fontSize: 14, fontWeight: '700', color: valley.tinta },
  track: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 6, backgroundColor: 'rgba(255,255,255,0.45)' },
  progress: { height: 6, backgroundColor: valley.tinta },
});
