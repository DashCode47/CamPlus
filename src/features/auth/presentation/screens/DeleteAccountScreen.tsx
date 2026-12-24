import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { Button } from '../../../../components/ui/Button';
import { FormField } from '../../../../components/ui/FormField';
import { Text } from '../../../../components/ui/Text';
import { TextField } from '../../../../components/ui/TextField';
import { valley } from '../../../../config/colors';
import { globalStyles } from '../../../../config/globalStyles';
import { ValleyBand } from '../../../home/valley/ValleyBand';
import { useAuthStore } from '../store/auth.store';

const CONFIRM_WORD = 'ELIMINAR';
/** The sun goes down as the word is written. */
const AFTERNOON = 16;
const NIGHT = 20;

const LOST = [
  { icon: 'account-outline', text: 'Tu perfil, tu foto y tu horario' },
  { icon: 'shopping-outline', text: 'Tus productos y lo que guardaste' },
  { icon: 'calendar-outline', text: 'Los eventos y planes que creaste, también para quienes se unieron' },
  { icon: 'car-outline', text: 'Tus viajes, solicitudes y calificaciones' },
  { icon: 'incognito', text: 'Tus confesiones y mensajes' },
];

export const DeleteAccountScreen = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const deleteAccount = useAuthStore(s => s.deleteAccount);
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const typed = word.trim().toUpperCase();
  const ready = typed === CONFIRM_WORD;
  const progress = CONFIRM_WORD.startsWith(typed) ? typed.length / CONFIRM_WORD.length : 0;

  const confirm = async () => {
    setBusy(true);
    setError(null);
    // On success the session closes and AuthContext goes back to the login screen.
    const problem = await deleteAccount();
    if (problem) {
      setError(problem);
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Eliminar mi cuenta" onBack={busy ? undefined : () => navigation.goBack()} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={{ paddingBottom: globalStyles.getBottomSafeArea(insets) + 16 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          <ValleyBand top={222} bottom={366} hour={AFTERNOON + (NIGHT - AFTERNOON) * progress} />
          <View style={styles.content}>
            <Text style={styles.title} accessibilityRole="header">Se borra para siempre</Text>
            <Text style={styles.text}>No podremos recuperar nada de esto:</Text>
            <View style={styles.lost}>
              {LOST.map((item, i) => (
                <View key={item.text} style={[styles.row, i > 0 && styles.divider]}>
                  <MaterialCommunityIcons name={item.icon} size={22} color="#B42318" />
                  <Text style={styles.rowText}>{item.text}</Text>
                </View>
              ))}
            </View>
            <FormField label={`Para confirmar, escribe ${CONFIRM_WORD}`} error={error}>
              <TextField
                value={word}
                onChangeText={setWord}
                autoCapitalize="characters"
                autoCorrect={false}
                editable={!busy}
                invalid={!!error}
                accessibilityLabel={`Escribe ${CONFIRM_WORD} para confirmar`}
              />
            </FormField>
            <Button label="Eliminar mi cuenta" variant="danger" onPress={confirm} disabled={!ready} loading={busy} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: valley.papel },
  content: { paddingHorizontal: 20, paddingTop: 20 },
  title: { fontSize: 28, lineHeight: 30, fontWeight: '800', color: valley.tinta, letterSpacing: -0.4 },
  text: { fontSize: 16, color: '#33413A', marginTop: 6, marginBottom: 14 },
  lost: { backgroundColor: '#FFFFFF', borderRadius: 4, borderTopRightRadius: 36, paddingHorizontal: 16, paddingVertical: 4, marginBottom: 22 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13, paddingRight: 8 },
  divider: { borderTopWidth: 1, borderTopColor: '#E1E9E6' },
  rowText: { flex: 1, fontSize: 16, lineHeight: 21, color: valley.tinta },
});
