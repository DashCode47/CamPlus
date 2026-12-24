import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { AuthStackParamList } from '../../../../navigation/types';
import { colors } from '../../../../config/colors';
import { MIN_PASSWORD } from '../../../../core/utils/auth-message';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { useAuthStore } from '../store/auth.store';
import { Text, TextInput } from '../../../../components/ui/Text';

const RESEND_SECONDS = 60;

/** Two steps: ask for the email, then the emailed code with the new password. */
export const ForgotPasswordScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList, 'ForgotPassword'>>();
  const route = useRoute<RouteProp<AuthStackParamList, 'ForgotPassword'>>();
  const { requestPasswordReset, resetPassword, login } = useAuthStore.getState();

  const [email, setEmail] = useState(route.params?.email ?? '');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const [changed, setChanged] = useState(false);

  useEffect(() => {
    if (wait <= 0) {return;}
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim());
  const codeOk = /^\d{6,10}$/.test(code);
  const passwordOk = password.length >= MIN_PASSWORD;

  const sendCode = async () => {
    setBusy(true);
    setError(null);
    const problem = await requestPasswordReset(email);
    setBusy(false);
    if (problem) {
      setError(problem);
      return;
    }
    setSent(true);
    setCode('');
    setWait(RESEND_SECONDS);
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    const problem = await resetPassword({ email, code, password });
    if (problem) {
      setError(problem);
      setBusy(false);
      return;
    }
    setChanged(true);
    try {
      // Signs in with the new password; AuthContext then opens the app.
      await login({ email: email.trim().toLowerCase(), password });
    } catch (e: any) {
      setError(e.message || null);
      setBusy(false);
    }
  };

  const primary = (label: string, onPress: () => void, enabled: boolean) => (
    <TouchableOpacity
      style={[styles.button, (!enabled || busy) && styles.buttonDisabled]}
      onPress={onPress}
      disabled={!enabled || busy}
      accessibilityRole="button"
      activeOpacity={0.85}>
      {busy ? <ActivityIndicator color={colors.white} /> : <Text style={styles.buttonText}>{label}</Text>}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <ScreenHeader title="Recuperar contraseña" onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {changed ? (
            <>
              <Text style={styles.title}>Tu contraseña ya cambió</Text>
              {error ? (
                <>
                  <Text style={styles.text}>Pero no pudimos iniciar tu sesión: {error}</Text>
                  {primary('Ir a iniciar sesión', () => navigation.goBack(), true)}
                </>
              ) : (
                <>
                  <Text style={styles.text}>Entrando a CamPlus…</Text>
                  <ActivityIndicator color={colors.primary} />
                </>
              )}
            </>
          ) : !sent ? (
            <>
              <Text style={styles.title}>¿Cuál es tu correo?</Text>
              <Text style={styles.text}>Te enviaremos un código para crear una contraseña nueva.</Text>
              <Text style={styles.label}>Correo electrónico</Text>
              {/* Keys: without them React reuses this field, and its keyboard, for the code. */}
              <TextInput
                key="email"
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                textContentType="username"
                autoComplete="email"
                accessibilityLabel="Correo electrónico"
              />
              {error ? <Text style={styles.error}>{error}</Text> : null}
              {primary('Enviar código', sendCode, emailOk)}
            </>
          ) : (
            <>
              <Text style={styles.title}>Revisa tu correo</Text>
              <Text style={styles.text}>
                Si hay una cuenta con {email.trim()}, te llegará un código. Mira también en correo no deseado.
              </Text>
              <Text style={styles.label}>Código</Text>
              <TextInput
                key="code"
                style={[styles.input, styles.code]}
                value={code}
                onChangeText={text => setCode(text.replace(/\D/g, ''))}
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                maxLength={10}
                accessibilityLabel="Código"
              />
              <Text style={styles.label}>Contraseña nueva</Text>
              <View style={styles.passwordRow}>
                <TextInput
                  style={[styles.input, styles.flex, styles.passwordInput]}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="newPassword"
                  autoComplete="new-password"
                  accessibilityLabel="Contraseña nueva"
                />
                <TouchableOpacity
                  style={styles.eye}
                  onPress={() => setShowPassword(!showPassword)}
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                  <MaterialCommunityIcons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={22} color="#5F6461" />
                </TouchableOpacity>
              </View>
              <Text style={styles.hint}>Mínimo {MIN_PASSWORD} caracteres.</Text>
              {error ? <Text style={styles.error}>{error}</Text> : null}
              {primary('Cambiar contraseña', save, codeOk && passwordOk)}
              <TouchableOpacity style={styles.link} onPress={sendCode} disabled={wait > 0 || busy} accessibilityRole="button">
                <Text style={[styles.linkText, wait > 0 && styles.linkOff]}>
                  {wait > 0 ? `Pedir otro código en ${wait} s` : 'Pedir otro código'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.link}
                onPress={() => {
                  setSent(false);
                  setError(null);
                }}
                disabled={busy}
                accessibilityRole="button">
                <Text style={styles.linkText}>Usar otro correo</Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: colors.white },
  content: { padding: 24, paddingBottom: 48 },
  title: { fontSize: 24, fontWeight: '800', color: colors.primaryDark },
  text: { fontSize: 15, lineHeight: 21, color: '#4F5451', marginTop: 6, marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', color: colors.primaryDark, marginTop: 8, marginBottom: 6 },
  input: {
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D5DAD7',
    backgroundColor: '#F5F7F6',
    paddingHorizontal: 16,
    fontSize: 16,
    color: colors.primaryDark,
  },
  code: { fontSize: 22, letterSpacing: 6, fontWeight: '700' },
  passwordRow: { flexDirection: 'row', alignItems: 'center' },
  passwordInput: { paddingRight: 52 },
  eye: { position: 'absolute', right: 0, width: 50, height: 50, alignItems: 'center', justifyContent: 'center' },
  hint: { fontSize: 13, color: '#5F6461', marginTop: 6 },
  error: { fontSize: 14, fontWeight: '600', color: '#B42318', marginTop: 12 },
  button: {
    marginTop: 20,
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: { opacity: 0.45 },
  buttonText: { fontSize: 16, fontWeight: '700', color: colors.white },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  linkText: { fontSize: 15, fontWeight: '600', color: colors.primary },
  linkOff: { color: '#5F6461' },
});
