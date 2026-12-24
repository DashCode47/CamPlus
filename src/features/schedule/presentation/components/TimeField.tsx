import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../../../config/colors';
import { MAX_SCALE_CONTROL, Text } from '../../../../components/ui/Text';

const HOURS = Array.from({ length: 17 }, (_, i) => i + 6); // 06 to 22
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);
const pad = (n: number) => String(n).padStart(2, '0');

interface TimeFieldProps {
  label: string;
  /** "HH:MM", 24h. */
  value: string;
  open: boolean;
  onToggle: () => void;
}

/** Shows the time; touching it opens the TimeGrid below. */
export const TimeField: React.FC<TimeFieldProps> = ({ label, value, open, onToggle }) => (
  <View style={styles.flex}>
    <Text style={styles.label}>{label}</Text>
    <TouchableOpacity
      style={[styles.field, open && styles.fieldOpen]}
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      accessibilityState={{ expanded: open }}
      activeOpacity={0.8}>
      <Text style={styles.value}>{value}</Text>
      <MaterialCommunityIcons name={open ? 'chevron-up' : 'chevron-down'} size={22} color={colors.primary} />
    </TouchableOpacity>
  </View>
);

/** Pick the hour, then the minutes: two touches and no keyboard. */
export const TimeGrid: React.FC<{ value: string; onChange: (value: string) => void }> = ({ value, onChange }) => {
  const [hour, minute] = value.split(':').map(Number);
  const cell = (n: number, selected: boolean, onPress: () => void, name: string) => (
    <TouchableOpacity
      key={n}
      style={[styles.cell, selected && styles.cellSelected]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ selected }}
      activeOpacity={0.7}>
      <Text style={[styles.cellText, selected && styles.cellTextSelected]} maxFontSizeMultiplier={MAX_SCALE_CONTROL}>
        {pad(n)}
      </Text>
    </TouchableOpacity>
  );
  return (
    <View style={styles.panel}>
      <Text style={styles.panelLabel}>Hora</Text>
      <View style={styles.grid}>
        {HOURS.map(h => cell(h, h === hour, () => onChange(`${pad(h)}:${pad(minute)}`), `${h} horas`))}
      </View>
      <Text style={styles.panelLabel}>Minutos</Text>
      <View style={styles.grid}>
        {MINUTES.map(m => cell(m, m === minute, () => onChange(`${pad(hour)}:${pad(m)}`), `${m} minutos`))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  label: { fontSize: 13, fontWeight: '600', color: '#555', marginTop: 12, marginBottom: 6 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#E3E6E4',
    borderRadius: 12,
    backgroundColor: '#FAFBFA',
  },
  fieldOpen: { borderColor: colors.primary, borderWidth: 1.5 },
  value: { fontSize: 17, fontWeight: '600', color: colors.primaryDark },
  panel: { marginTop: 10, padding: 12, borderRadius: 14, backgroundColor: '#F1F5F3' },
  panelLabel: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginBottom: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
  // Six per row.
  cell: { width: '16.66%', height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 10 },
  cellSelected: { backgroundColor: colors.primary },
  cellText: { fontSize: 16, color: colors.primaryDark },
  cellTextSelected: { color: colors.white, fontWeight: '700' },
});
