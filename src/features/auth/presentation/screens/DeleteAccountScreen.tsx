import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../../../config/colors';
import { globalStyles } from '../../../../config/globalStyles';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { useAuthStore } from '../store/auth.store';
import { Text, TextInput } from '../../../../components/ui/Text';

const CONFIRM_WORD = 'ELIMINAR';
const DANGER = '#B42318';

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

  const ready = word.trim().toUpperCase() === CONFIRM_WORD;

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
          contentContainerStyle={[styles.content, { paddingBottom: globalStyles.getBottomSafeArea(insets) + 60 }]}
          keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Se borra para siempre</Text>
          <Text style={styles.text}>No podremos recuperar nada de esto:</Text>
          <View style={styles.card}>
            {LOST.map(item => (
              <View key={item.text} style={styles.row}>
                <MaterialCommunityIcons name={item.icon} size={20} color="#5F6461" />
                <Text style={styles.rowText}>{item.text}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.label}>Para confirmar, escribe {CONFIRM_WORD}</Text>
          <TextInput
            style={styles.input}
            value={word}
            onChangeText={setWord}
            autoCapitalize="characters"
            autoCorrect={false}
            editable={!busy}
            accessibilityLabel={`Escribe ${CONFIRM_WORD} para confirmar`}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <TouchableOpacity
            style={[styles.button, (!ready || busy) && styles.buttonDisabled]}
            onPress={confirm}
            disabled={!ready || busy}
            accessibilityRole="button"
            activeOpacity={0.85}>
            {busy ? <ActivityIndicator color={colors.white} /> : <Text style={styles.buttonText}>Eliminar mi cuenta</Text>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: '#F5F7F6' },
  content: { padding: 24 },
  title: { fontSize: 24, fontWeight: '800', color: colors.primaryDark },
  text: { fontSize: 15, color: '#4F5451', marginTop: 6, marginBottom: 14 },
  card: { backgroundColor: colors.white, borderRadius: 18, padding: 18, gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowText: { flex: 1, fontSize: 15, lineHeight: 20, color: colors.primaryDark },
  label: { fontSize: 15, fontWeight: '600', color: colors.primaryDark, marginTop: 24, marginBottom: 8 },
  input: {
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D5DAD7',
    backgroundColor: colors.white,
    paddingHorizontal: 16,
    fontSize: 16,
    color: colors.primaryDark,
  },
  error: { fontSize: 14, fontWeight: '600', color: DANGER, marginTop: 12 },
  button: { marginTop: 20, minHeight: 52, borderRadius: 14, backgroundColor: DANGER, alignItems: 'center', justifyContent: 'center' },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { fontSize: 16, fontWeight: '700', color: colors.white },
});
