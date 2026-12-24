import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Button } from '../../../../components/ui/Button';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { tick } from '../../../../core/utils/haptics';
import { BottomSheet } from '../../../confessions/presentation/components/BottomSheet';
import { formatDay, formatTime, shiftDay, shiftTime } from '../../utils/trip-format';
import { Seats } from './Seats';

/** Fields shared by Crear viaje and Editar viaje. */

export const FormSection: React.FC<{ title: string; hint?: string; children: React.ReactNode }> = ({ title, hint, children }) => (
  <View style={styles.section}>
    <Text style={styles.title} accessibilityRole="header">{title}</Text>
    {children}
    {hint ? <Text style={styles.hint}>{hint}</Text> : null}
  </View>
);

export const FieldLabel: React.FC<{ children: string }> = ({ children }) => <Text style={styles.label}>{children}</Text>;

const Stepper: React.FC<{ label: string; value: string; onChange: (step: 1 | -1) => void }> = ({ label, value, onChange }) => {
  const button = (step: 1 | -1) => (
    <TouchableOpacity
      style={styles.step}
      onPress={() => { tick(); onChange(step); }}
      accessibilityRole="button"
      accessibilityLabel={`${step > 0 ? 'Aumentar' : 'Disminuir'} ${label.toLowerCase()}`}>
      <MaterialCommunityIcons name={step > 0 ? 'chevron-up' : 'chevron-down'} size={30} color={valley.selva} />
    </TouchableOpacity>
  );
  return (
    <View style={styles.stepper}>
      <Text style={styles.label}>{label}</Text>
      {button(1)}
      <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit accessibilityLabel={`${label}: ${value}`}>{value}</Text>
      {button(-1)}
    </View>
  );
};

/**
 * Day and time. Each opens its sheet; nothing changes until "Listo".
 * Without a value it asks to choose, starting from `suggested`.
 */
export const DepartureFields: React.FC<{ value: Date | null; suggested?: Date; onChange: (date: Date) => void; verb?: string }> = ({ value, suggested, onChange, verb = 'sales' }) => {
  const [open, setOpen] = useState<'day' | 'time' | null>(null);
  // Outlives `open`, so the sheet does not go blank while it slides out.
  const [kind, setKind] = useState<'day' | 'time'>('day');
  const [draft, setDraft] = useState(() => value ?? suggested ?? new Date());
  const edit = (next: 'day' | 'time') => {
    setDraft(value ?? suggested ?? new Date());
    setKind(next);
    setOpen(next);
  };
  const day = value ? formatDay(value) : 'Elegir';
  const time = value ? formatTime(value) : 'Elegir';
  return (
    <>
      <View style={styles.pair}>
        <TouchableOpacity style={styles.field} onPress={() => edit('day')} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel={`Día en que ${verb}: ${day}`}>
          <Text style={styles.label}>Día</Text>
          <Text style={styles.fieldValue} numberOfLines={1} adjustsFontSizeToFit>{day}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.field} onPress={() => edit('time')} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel={`Hora en que ${verb}: ${time}`}>
          <Text style={styles.label}>Hora</Text>
          <Text style={styles.fieldValue} numberOfLines={1} adjustsFontSizeToFit>{time}</Text>
        </TouchableOpacity>
      </View>

      <BottomSheet visible={open !== null} onClose={() => setOpen(null)}>
        <Text style={styles.title}>{kind === 'day' ? `¿Qué día ${verb}?` : `¿A qué hora ${verb}?`}</Text>
        <Text style={styles.hint}>
          {kind === 'day'
            ? draft.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
            : 'En formato de 24 horas.'}
        </Text>
        <View style={styles.steppers}>
          {kind === 'day' ? (
            <>
              <Stepper label="Día" value={String(draft.getDate())} onChange={n => setDraft(d => shiftDay(d, { days: n }))} />
              <Stepper label="Mes" value={draft.toLocaleDateString('es-ES', { month: 'short' })} onChange={n => setDraft(d => shiftDay(d, { months: n }))} />
              <Stepper label="Año" value={String(draft.getFullYear())} onChange={n => setDraft(d => shiftDay(d, { months: n * 12 }))} />
            </>
          ) : (
            <>
              <Stepper label="Hora" value={String(draft.getHours()).padStart(2, '0')} onChange={n => setDraft(d => shiftTime(d, { hours: n }))} />
              <Stepper label="Minutos" value={String(draft.getMinutes()).padStart(2, '0')} onChange={n => setDraft(d => shiftTime(d, { minutes: n * 5 }))} />
            </>
          )}
        </View>
        <View style={styles.pair}>
          <Button label="Cancelar" variant="secondary" onPress={() => setOpen(null)} style={styles.flex} />
          <Button label="Listo" onPress={() => { onChange(draft); setOpen(null); }} style={styles.flex} />
        </View>
      </BottomSheet>
    </>
  );
};

/** Free seats, drawn as they will show on the trip. */
export const SeatsField: React.FC<{ value: number; min: number; max?: number; /** Shown at zero. */ emptyText?: string; onChange: (seats: number) => void }> = ({ value, min, max = 10, emptyText = '¿Cuántas personas pueden ir contigo?', onChange }) => {
  const button = (step: 1 | -1) => {
    const next = value + step;
    const disabled = next < min || next > max;
    return (
      <TouchableOpacity
        style={[styles.round, disabled && styles.off]}
        disabled={disabled}
        onPress={() => { tick(); onChange(next); }}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        accessibilityLabel={step > 0 ? 'Aumentar puestos' : 'Disminuir puestos'}>
        <MaterialCommunityIcons name={step > 0 ? 'plus' : 'minus'} size={26} color={valley.tinta} />
      </TouchableOpacity>
    );
  };
  return (
    <View style={styles.seats}>
      <View style={styles.seatsRow}>
        {button(-1)}
        <Text style={styles.seatsValue} accessibilityLabel={`${value} puestos libres`}>{value}</Text>
        {button(1)}
      </View>
      {value > 0 ? <Seats taken={value} free={0} /> : <Text style={styles.hint}>{emptyText}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  section: { gap: 10 },
  title: { fontSize: 24, fontWeight: '800', color: valley.tinta, letterSpacing: -0.3 },
  label: { fontSize: 14, fontWeight: '600', color: '#4C5A53' },
  hint: { fontSize: 14, lineHeight: 20, color: '#4C5A53' },
  pair: { flexDirection: 'row', gap: 10 },
  field: { flex: 1, minHeight: 76, justifyContent: 'center', paddingHorizontal: 16, backgroundColor: '#FFFFFF', borderRadius: 6, borderTopRightRadius: 28 },
  fieldValue: { fontSize: 25, fontWeight: '800', color: valley.tinta, letterSpacing: -0.4 },
  steppers: { flexDirection: 'row', gap: 8, marginVertical: 18 },
  stepper: { flex: 1, alignItems: 'center', gap: 4 },
  step: { alignSelf: 'stretch', height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 6, backgroundColor: '#E9EFEC' },
  value: { fontSize: 36, lineHeight: 46, fontWeight: '800', color: valley.tinta, letterSpacing: -0.8 },
  seats: { gap: 12, padding: 16, backgroundColor: '#FFFFFF', borderRadius: 6, borderBottomRightRadius: 34 },
  seatsRow: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  seatsValue: { minWidth: 48, textAlign: 'center', fontSize: 40, lineHeight: 46, fontWeight: '800', color: valley.tinta },
  round: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 6, borderTopRightRadius: 24, backgroundColor: valley.maiz },
  off: { backgroundColor: '#E9EFEC', opacity: 0.6 },
});
