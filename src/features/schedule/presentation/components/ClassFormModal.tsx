import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Keyboard,
} from 'react-native';
import { KeyboardAvoidingView } from '../../../../components/ui/KeyboardAvoidingView';
import { Modal } from '../../../../components/ui/Modal';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { valley } from '../../../../config/colors';
import {
  CLASS_COLORS,
  CLASS_COLOR_NAMES,
  ClassSession,
  ClassSessionInput,
  DAY_LABELS,
  DAY_SHORT_LABELS,
  DayOfWeek,
} from '../../domain/entities/class-session.entity';
import { endAfterMove, overlaps, toMinutes } from '../../utils/schedule.utils';
import { TimeField, TimeGrid } from './TimeField';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../../../../components/ui/Button';
import { Chip } from '../../../../components/ui/Chip';
import { FormField } from '../../../../components/ui/FormField';
import { Text } from '../../../../components/ui/Text';
import { TextField } from '../../../../components/ui/TextField';
import { inkOn } from '../../utils/day-plots';
import { DialogHost, showDialog } from '../../../../components/Dialog';

const DAYS: DayOfWeek[] = [1, 2, 3, 4, 5, 6];

interface ClassFormModalProps {
  visible: boolean;
  initial?: ClassSession | null;
  defaultDay: DayOfWeek;
  existing: ClassSession[];
  onClose: () => void;
  onSave: (input: ClassSessionInput, id?: string) => Promise<string | null>;
  onDelete: (id: string) => Promise<string | null>;
}

export const ClassFormModal: React.FC<ClassFormModalProps> = ({
  visible,
  initial,
  defaultDay,
  existing,
  onClose,
  onSave,
  onDelete,
}) => {
  const insets = useSafeAreaInsets();
  const [subject, setSubject] = useState('');
  // A new class can be on several days at once; an existing one is one day.
  const [days, setDays] = useState<DayOfWeek[]>([defaultDay]);
  const [openTime, setOpenTime] = useState<'start' | 'end' | null>(null);
  const [startTime, setStartTime] = useState('07:00');
  const [endTime, setEndTime] = useState('09:00');
  const [classroom, setClassroom] = useState('');
  const [teacher, setTeacher] = useState('');
  const [color, setColor] = useState(CLASS_COLORS[0]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {return;}
    setSubject(initial?.subject ?? '');
    setDays([initial?.dayOfWeek ?? defaultDay]);
    setOpenTime(null);
    setStartTime(initial?.startTime ?? '07:00');
    setEndTime(initial?.endTime ?? '09:00');
    setClassroom(initial?.classroom ?? '');
    setTeacher(initial?.teacher ?? '');
    setColor(initial?.color ?? CLASS_COLORS[existing.length % CLASS_COLORS.length]);
    setError(null);
    // Only on opening: saving several days changes `existing` while the form is up.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, initial]);

  const toggleDay = (day: DayOfWeek) => {
    setError(null);
    if (initial) {
      setDays([day]);
    } else {
      setDays(prev => (prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day].sort((x, y) => x - y)));
    }
  };

  const changeStart = (value: string) => {
    setEndTime(endAfterMove(startTime, endTime, value));
    setStartTime(value);
  };

  const handleSave = async () => {
    if (!subject.trim()) {return setError('Escribe el nombre de la materia.');}
    if (days.length === 0) {return setError('Elige al menos un día.');}
    if (toMinutes(endTime) <= toMinutes(startTime)) {return setError('La hora de fin debe ser después del inicio.');}

    for (const dayOfWeek of days) {
      const clash = existing.find(c => c.id !== initial?.id && overlaps({ dayOfWeek, startTime, endTime }, c));
      if (clash) {
        return setError(`El ${DAY_LABELS[dayOfWeek].toLowerCase()} se cruza con ${clash.subject} (${clash.startTime}–${clash.endTime}).`);
      }
    }

    setSaving(true);
    setError(null);
    setOpenTime(null);
    const failed: DayOfWeek[] = [];
    for (const dayOfWeek of days) {
      const message = await onSave({ subject, dayOfWeek, startTime, endTime, classroom, teacher, color }, initial?.id);
      if (message) {failed.push(dayOfWeek);}
    }
    setSaving(false);
    if (failed.length === 0) {return onClose();}
    // The days that were saved are done; only the missing ones stay selected.
    const some = failed.length < days.length;
    setDays(failed);
    setError(some
      ? `Faltó guardar: ${failed.map(d => DAY_LABELS[d].toLowerCase()).join(', ')}. Toca Guardar para intentarlo otra vez.`
      : 'No se pudo guardar. Revisa tu conexión e intenta de nuevo.');
  };

  const handleDelete = () => {
    if (!initial) {return;}
    showDialog('Eliminar clase', `¿Eliminar ${initial.subject} de tu horario?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          setSaving(true);
          const message = await onDelete(initial.id);
          setSaving(false);
          if (message) {setError('No se pudo eliminar. Intenta de nuevo.');}
          else {onClose();}
        },
      },
    ]);
  };

  // A class saved with an older color can keep it.
  const palette = initial && !CLASS_COLORS.includes(initial.color) ? [initial.color, ...CLASS_COLORS] : CLASS_COLORS;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.backdrop}>
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle} accessibilityRole="header">{initial ? 'Editar clase' : 'Nueva clase'}</Text>
            <TouchableOpacity style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar">
              <MaterialCommunityIcons name="close" size={24} color={valley.tinta} />
            </TouchableOpacity>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}>
            <FormField label="Materia">
              <TextField value={subject} onChangeText={setSubject} placeholder="Ej. Cálculo Diferencial" accessibilityLabel="Materia" maxLength={80} />
            </FormField>

            <FormField label={initial ? 'Día' : 'Días (puedes elegir varios)'}>
              <View style={styles.chips}>
                {DAYS.map(day => (
                  <Chip key={day} label={DAY_SHORT_LABELS[day]} selected={days.includes(day)} onPress={() => toggleDay(day)} />
                ))}
              </View>
            </FormField>

            <View style={styles.times}>
              <View style={styles.timeRow}>
                <TimeField
                  label="Inicio"
                  value={startTime}
                  open={openTime === 'start'}
                  onToggle={() => { Keyboard.dismiss(); setOpenTime(openTime === 'start' ? null : 'start'); }}
                />
                <TimeField
                  label="Fin"
                  value={endTime}
                  open={openTime === 'end'}
                  onToggle={() => { Keyboard.dismiss(); setOpenTime(openTime === 'end' ? null : 'end'); }}
                />
              </View>
              {openTime === 'start' ? <TimeGrid value={startTime} onChange={changeStart} /> : null}
              {openTime === 'end' ? <TimeGrid value={endTime} onChange={setEndTime} /> : null}
            </View>

            <FormField label="Aula (opcional)">
              <TextField value={classroom} onChangeText={setClassroom} placeholder="Ej. B-203" accessibilityLabel="Aula" maxLength={40} />
            </FormField>
            <FormField label="Docente (opcional)">
              <TextField value={teacher} onChangeText={setTeacher} placeholder="Ej. Ing. Pérez" accessibilityLabel="Docente" maxLength={60} />
            </FormField>

            <FormField label="Color">
              <View style={styles.colors}>
                {palette.map(c => (
                  <TouchableOpacity
                    key={c}
                    style={[styles.color, { backgroundColor: c }]}
                    onPress={() => setColor(c)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: color === c }}
                    accessibilityLabel={`Color ${CLASS_COLOR_NAMES[c] ?? 'actual'}`}>
                    {color === c ? <MaterialCommunityIcons name="check-bold" size={22} color={inkOn(c)} /> : null}
                  </TouchableOpacity>
                ))}
              </View>
            </FormField>

            {error ? <Text style={styles.error} accessibilityLiveRegion="polite" accessibilityRole="alert">{error}</Text> : null}

            <Button label={days.length > 1 ? `Guardar en ${days.length} días` : 'Guardar'} onPress={handleSave} loading={saving} />
            {initial ? (
              <TouchableOpacity style={styles.delete} onPress={handleDelete} disabled={saving} accessibilityRole="button" accessibilityLabel="Eliminar clase">
                <MaterialCommunityIcons name="trash-can-outline" size={20} color="#B42318" />
                <Text style={styles.deleteText}>Eliminar clase</Text>
              </TouchableOpacity>
            ) : null}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
      <DialogHost active={visible} />
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(4,19,12,0.5)' },
  sheet: {
    maxHeight: '90%',
    paddingHorizontal: 20,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 48,
    backgroundColor: valley.papel,
  },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 18, paddingBottom: 12 },
  sheetTitle: { fontSize: 28, fontWeight: '800', color: valley.tinta, letterSpacing: -0.3 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  times: { marginBottom: 18 },
  timeRow: { flexDirection: 'row', gap: 12 },
  colors: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  color: { width: 44, height: 44, borderRadius: 4, borderTopRightRadius: 22, alignItems: 'center', justifyContent: 'center' },
  error: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: '#B42318', marginBottom: 14 },
  delete: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, minHeight: 48, marginTop: 6 },
  deleteText: { fontSize: 15, fontWeight: '700', color: '#B42318' },
});
