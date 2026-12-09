import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../../../config/colors';
import {
  CLASS_COLORS,
  ClassSession,
  ClassSessionInput,
  DAY_SHORT_LABELS,
  DayOfWeek,
} from '../../domain/entities/class-session.entity';
import { TIME_REGEX, overlaps, toMinutes } from '../../utils/schedule.utils';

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

/** Accepts "7", "730", "7:30", "07:30" and normalizes to "07:30". */
const normalizeTime = (raw: string): string => {
  const digits = raw.replace(/\D/g, '');
  if (!digits) {return '';}
  let h: string;
  let m: string;
  if (digits.length <= 2) {
    h = digits;
    m = '00';
  } else {
    h = digits.slice(0, digits.length - 2);
    m = digits.slice(-2);
  }
  return `${h.padStart(2, '0').slice(-2)}:${m}`;
};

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
  const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>(defaultDay);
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
    setDayOfWeek(initial?.dayOfWeek ?? defaultDay);
    setStartTime(initial?.startTime ?? '07:00');
    setEndTime(initial?.endTime ?? '09:00');
    setClassroom(initial?.classroom ?? '');
    setTeacher(initial?.teacher ?? '');
    setColor(initial?.color ?? CLASS_COLORS[existing.length % CLASS_COLORS.length]);
    setError(null);
  }, [visible, initial, defaultDay, existing.length]);

  const handleSave = async () => {
    const start = normalizeTime(startTime);
    const end = normalizeTime(endTime);
    setStartTime(start);
    setEndTime(end);

    if (!subject.trim()) {return setError('Escribe el nombre de la materia.');}
    if (!TIME_REGEX.test(start) || !TIME_REGEX.test(end)) {return setError('Usa horas válidas, por ejemplo 07:00 y 09:00.');}
    if (toMinutes(end) <= toMinutes(start)) {return setError('La hora de fin debe ser después del inicio.');}

    const clash = existing.find(c => c.id !== initial?.id && overlaps({ dayOfWeek, startTime: start, endTime: end }, c));
    if (clash) {return setError(`Se cruza con ${clash.subject} (${clash.startTime}–${clash.endTime}).`);}

    setSaving(true);
    setError(null);
    const message = await onSave(
      { subject, dayOfWeek, startTime: start, endTime: end, classroom, teacher, color },
      initial?.id,
    );
    setSaving(false);
    if (message) {setError('No se pudo guardar. Revisa tu conexión e intenta de nuevo.');}
    else {onClose();}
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
            <TouchableOpacity onPress={onClose} hitSlop={10}>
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
              placeholderTextColor="#aaa"
              maxLength={80}
            />

            <Text style={styles.label}>Día</Text>
            <View style={styles.chips}>
              {DAYS.map(day => (
                <TouchableOpacity
                  key={day}
                  style={[styles.chip, dayOfWeek === day && styles.chipActive]}
                  onPress={() => setDayOfWeek(day)}>
                  <Text style={[styles.chipText, dayOfWeek === day && styles.chipTextActive]}>
                    {DAY_SHORT_LABELS[day]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.timeRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Inicio</Text>
                <TextInput
                  style={styles.input}
                  value={startTime}
                  onChangeText={setStartTime}
                  onBlur={() => setStartTime(normalizeTime(startTime))}
                  placeholder="07:00"
                  placeholderTextColor="#aaa"
                  keyboardType="numbers-and-punctuation"
                  maxLength={5}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Fin</Text>
                <TextInput
                  style={styles.input}
                  value={endTime}
                  onChangeText={setEndTime}
                  onBlur={() => setEndTime(normalizeTime(endTime))}
                  placeholder="09:00"
                  placeholderTextColor="#aaa"
                  keyboardType="numbers-and-punctuation"
                  maxLength={5}
                />
              </View>
            </View>

            <Text style={styles.label}>Aula (opcional)</Text>
            <TextInput
              style={styles.input}
              value={classroom}
              onChangeText={setClassroom}
              placeholder="Ej. B-203"
              placeholderTextColor="#aaa"
              maxLength={40}
            />

            <Text style={styles.label}>Docente (opcional)</Text>
            <TextInput
              style={styles.input}
              value={teacher}
              onChangeText={setTeacher}
              placeholder="Ej. Ing. Pérez"
              placeholderTextColor="#aaa"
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
              {saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.saveText}>Guardar</Text>}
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
