import React from 'react';
import { StyleSheet, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Button } from '../../../../components/ui/Button';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { BottomSheet } from '../../../confessions/presentation/components/BottomSheet';

const STEPS = [
  { icon: 'card-text-outline', text: 'Confirma por mensaje el auto y la placa.' },
  { icon: 'account-group-outline', text: 'Encuéntrense en un lugar concurrido.' },
  { icon: 'share-variant-outline', text: 'Comparte tu viaje con alguien de confianza.' },
];

/** What CamPlus does not check and how to look after yourself. */
export const SafetySheet: React.FC<{ visible: boolean; onClose: () => void }> = ({ visible, onClose }) => (
  <BottomSheet visible={visible} onClose={onClose}>
    <Text style={styles.title} accessibilityRole="header">Viaja con cuidado</Text>
    <Text style={styles.text}>
      CamPlus conecta a estudiantes que comparten ruta, pero no verifica la identidad de conductores ni pasajeros.
    </Text>
    {STEPS.map(step => (
      <View key={step.icon} style={styles.step}>
        <MaterialCommunityIcons name={step.icon} size={24} color={valley.selva} />
        <Text style={styles.stepText}>{step.text}</Text>
      </View>
    ))}
    <Button label="Entendido" onPress={onClose} style={styles.button} />
  </BottomSheet>
);

const styles = StyleSheet.create({
  title: { fontSize: 28, lineHeight: 30, fontWeight: '800', color: valley.tinta, letterSpacing: -0.4 },
  text: { fontSize: 16, lineHeight: 23, color: '#33413A', marginTop: 6, marginBottom: 8 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 48 },
  stepText: { flex: 1, fontSize: 16, lineHeight: 22, fontWeight: '600', color: valley.tinta },
  button: { marginTop: 16 },
});
