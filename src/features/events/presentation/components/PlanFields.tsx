import React from 'react';
import { ScrollView, StyleSheet, Switch, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Chip } from '../../../../components/ui/Chip';
import { FormField } from '../../../../components/ui/FormField';
import { Text } from '../../../../components/ui/Text';
import { TextField } from '../../../../components/ui/TextField';
import { valley } from '../../../../config/colors';
import { tick } from '../../../../core/utils/haptics';
import { PlanCategory } from '../../domain/entities/plan.entity';
import { PLAN_CATEGORIES } from '../utils/plan-format';

/** Fields shared by Nuevo plan and Editar plan. */

export const PLAN_LIMITS = { title: 80, place: 60, details: 300, minSpots: 2, maxSpots: 50 };

/** Common meeting points on campus, offered as one-tap places. */
const PLACE_SUGGESTIONS = ['Biblioteca', 'Canchas', 'Comedor', 'Coliseo', 'Cafetería'];

/** Chips in one line that runs to the edges of the screen. */
export const ChipLine: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.line} keyboardShouldPersistTaps="handled">
    {children}
  </ScrollView>
);

export const CategoryField: React.FC<{ value: PlanCategory | null; onChange: (category: PlanCategory) => void }> = ({ value, onChange }) => (
  <FormField label="Tipo">
    <View style={styles.wrap}>
      {(Object.keys(PLAN_CATEGORIES) as PlanCategory[]).map(c => (
        <Chip
          key={c}
          label={PLAN_CATEGORIES[c].label}
          color={PLAN_CATEGORIES[c].color}
          ink={PLAN_CATEGORIES[c].ink}
          selected={value === c}
          onPress={() => onChange(c)}
        />
      ))}
    </View>
  </FormField>
);

export const PlaceField: React.FC<{ value: string; onChange: (place: string) => void }> = ({ value, onChange }) => (
  <FormField label="Dónde">
    <TextField icon="map-marker-outline" placeholder="Lugar del campus" accessibilityLabel="Dónde" value={value} onChangeText={onChange} maxLength={PLAN_LIMITS.place} />
    <View style={[styles.wrap, styles.below]}>
      {PLACE_SUGGESTIONS.map(p => <Chip key={p} label={p} selected={value === p} onPress={() => onChange(value === p ? '' : p)} />)}
    </View>
  </FormField>
);

export const DetailsField: React.FC<{ value: string; onChange: (details: string) => void }> = ({ value, onChange }) => (
  <FormField label="Detalles (opcional)">
    <TextField
      placeholder="Qué llevar, nivel, punto de encuentro"
      accessibilityLabel="Detalles"
      value={value}
      onChangeText={onChange}
      multiline
      // Longer details written before this limit are kept.
      maxLength={Math.max(PLAN_LIMITS.details, value.length)}
    />
  </FormField>
);

/** `null` is a plan without a limit. */
export const SpotsField: React.FC<{ value: number | null; min?: number; onChange: (spots: number) => void }> = ({ value, min = PLAN_LIMITS.minSpots, onChange }) => {
  const button = (step: 1 | -1) => {
    const next = value === null ? Math.max(min, 5) : value + step;
    const disabled = next < min || next > PLAN_LIMITS.maxSpots;
    return (
      <TouchableOpacity
        style={[styles.step, disabled && styles.off]}
        disabled={disabled}
        onPress={() => { tick(); onChange(next); }}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        accessibilityLabel={step > 0 ? 'Más cupos' : 'Menos cupos'}>
        <MaterialCommunityIcons name={step > 0 ? 'plus' : 'minus'} size={24} color={valley.tinta} />
      </TouchableOpacity>
    );
  };
  return (
    <View style={styles.setting}>
      <View style={styles.flex}>
        <Text style={styles.settingTitle}>Cupos</Text>
        <Text style={styles.settingHint}>{value === null ? 'Ahora no tiene límite' : 'Contándote a ti'}</Text>
      </View>
      {button(-1)}
      <Text style={styles.spots} accessibilityLabel={value === null ? 'Sin límite de cupos' : `${value} cupos`}>{value ?? '∞'}</Text>
      {button(1)}
    </View>
  );
};

export const ApprovalField: React.FC<{ value: boolean; onChange: (approval: boolean) => void }> = ({ value, onChange }) => (
  <View style={styles.setting}>
    <View style={styles.flex}>
      <Text style={styles.settingTitle}>Aprobar quién entra</Text>
      <Text style={styles.settingHint}>{value ? 'Tú aceptas cada solicitud' : 'Cualquiera se une al instante'}</Text>
    </View>
    <Switch value={value} onValueChange={onChange} trackColor={{ true: valley.selva, false: '#A9B8B0' }} accessibilityLabel="Aprobar quién entra" />
  </View>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bleed: { marginHorizontal: -20 },
  line: { gap: 8, paddingHorizontal: 20 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  below: { marginTop: 10 },
  setting: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 76,
    padding: 14,
    marginBottom: 10,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  settingTitle: { fontSize: 17, fontWeight: '700', color: valley.tinta },
  settingHint: { fontSize: 14, lineHeight: 19, color: '#4C5A53' },
  step: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 6, borderTopRightRadius: 22, backgroundColor: valley.maiz },
  off: { opacity: 0.4 },
  spots: { minWidth: 40, textAlign: 'center', fontSize: 30, fontWeight: '800', color: valley.tinta },
});
