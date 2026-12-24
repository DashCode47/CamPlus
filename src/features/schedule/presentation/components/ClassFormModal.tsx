import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  Keyboard,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../../../config/colors';
import {
  CLASS_COLORS,
  ClassSession,
  ClassSessionInput,
  DAY_LABELS,
  DAY_SHORT_LABELS,
  DayOfWeek,
} from '../../domain/entities/class-session.entity';
import { endAfterMove, overlaps, toMinutes } from '../../utils/schedule.utils';
import { TimeField, TimeGrid } from './TimeField';
import { Text, TextInput } from '../../../../components/ui/Text';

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
    Alert.alert('Eliminar clase', `¿Eliminar ${initial.subject} de tu horario?`, [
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

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>{initial ? 'Editar clase' : 'Nueva clase'}</Text>
            <TouchableOpacity onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Cerrar">
              <MaterialCommunityIcons name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>

          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Text style={styles.label}>Materia</Text>
            <TextInput
              style={styles.input}
              value={subject}
              onChangeText={setSubject}
              placeholder="Ej. Cálculo Diferencial"
              placeholderTextColor={colors.textMuted}
              maxLength={80}
            />

            <Text style={styles.label}>{initial ? 'Día' : 'Días (puedes elegir varios)'}</Text>
            <View style={styles.chips}>
              {DAYS.map(day => (
                <TouchableOpacity
                  key={day}
                  style={[styles.chip, days.includes(day) && styles.chipActive]}
                  onPress={() => toggleDay(day)}
                  accessibilityRole={initial ? 'radio' : 'checkbox'}
                  accessibilityState={{ checked: days.includes(day) }}
                  accessibilityLabel={DAY_LABELS[day]}>
                  <Text style={[styles.chipText, days.includes(day) && styles.chipTextActive]}>
                    {DAY_SHORT_LABELS[day]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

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

            <Text style={styles.label}>Aula (opcional)</Text>
            <TextInput
              style={styles.input}
              value={classroom}
              onChangeText={setClassroom}
              placeholder="Ej. B-203"
              placeholderTextColor={colors.textMuted}
              maxLength={40}
            />

            <Text style={styles.label}>Docente (opcional)</Text>
            <TextInput
              style={styles.input}
              value={teacher}
              onChangeText={setTeacher}
              placeholder="Ej. Ing. Pérez"
              placeholderTextColor={colors.textMuted}
              maxLength={60}
            />

            <Text style={styles.label}>Color</Text>
            <View style={styles.colors}>
              {CLASS_COLORS.map(c => (
                <TouchableOpacity
                  key={c}
                  style={[styles.colorDot, { backgroundColor: c }, color === c && styles.colorDotActive]}
                  onPress={() => setColor(c)}
                  accessibilityLabel={`Color ${c}`}
                />
              ))}
            </View>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <TouchableOpacity style={styles.saveButton} onPress={handleSave} disabled={saving}>
              {saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.saveText}>{days.length > 1 ? `Guardar en ${days.length} días` : 'Guardar'}</Text>}
            </TouchableOpacity>

            {initial ? (
              <TouchableOpacity style={styles.deleteButton} onPress={handleDelete} disabled={saving}>
                <MaterialCommunityIcons name="trash-can-outline" size={18} color={colors.error} />
                <Text style={styles.deleteText}>Eliminar clase</Text>
              </TouchableOpacity>
            ) : null}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingBottom: 32,
    maxHeight: '90%',
  },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: '#ddd', marginTop: 8 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14 },
  sheetTitle: { fontSize: 20, fontWeight: '700', color: colors.primaryDark },
  label: { fontSize: 13, fontWeight: '600', color: '#555', marginTop: 12, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#E3E6E4',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.primaryDark,
    backgroundColor: '#FAFBFA',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  chipActive: { backgroundColor: colors.primary },
  chipText: { color: colors.primary, fontWeight: '600' },
  chipTextActive: { color: colors.white },
  timeRow: { flexDirection: 'row', gap: 12 },
  colors: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  colorDot: { width: 30, height: 30, borderRadius: 15 },
  colorDotActive: { borderWidth: 3, borderColor: colors.primaryDark },
  error: { color: colors.error, marginTop: 14, fontSize: 13 },
  saveButton: {
    marginTop: 20,
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveText: { color: colors.white, fontSize: 16, fontWeight: '700' },
  deleteButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
    paddingVertical: 8,
  },
  deleteText: { color: colors.error, fontWeight: '600' },
});
