import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { AuthStackParamList } from '../../../../navigation/types';
import { colors, valley } from '../../../../config/colors';
import { MIN_PASSWORD } from '../../../../core/utils/auth-message';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { useAuthStore } from '../store/auth.store';
import { Button } from '../../../../components/ui/Button';
import { FormField } from '../../../../components/ui/FormField';
import { Text } from '../../../../components/ui/Text';
import { TextField } from '../../../../components/ui/TextField';
import { ValleyBand } from '../../../home/valley/ValleyBand';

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
    <Button label={label} onPress={onPress} disabled={!enabled} loading={busy} style={styles.button} />
  );
  // It is night until the code is sent, and day once the password changes.
  const hour = changed ? 9.5 : sent ? 6.8 : 21;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader title="Recuperar contraseña" onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <ValleyBand top={192} bottom={366} hour={hour} />
          <View style={styles.content}>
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
                  <ActivityIndicator color={valley.selva} />
                </>
              )}
            </>
          ) : !sent ? (
            <>
              <Text style={styles.title}>¿Cuál es tu correo?</Text>
              <Text style={styles.text}>Te enviaremos un código para crear una contraseña nueva.</Text>
              {/* Keys: without them React reuses this field, and its keyboard, for the code. */}
              <FormField key="email" label="Correo" error={error}>
              <TextField
                icon="email-outline"
                invalid={!!error}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                textContentType="username"
                autoComplete="email"
                accessibilityLabel="Correo"
              />
              </FormField>
              {primary('Enviar código', sendCode, emailOk)}
            </>
          ) : (
            <>
              <Text style={styles.title}>Revisa tu correo</Text>
              <Text style={styles.text}>
                Si hay una cuenta con {email.trim()}, te llegará un código. Mira también en correo no deseado.
              </Text>
              <FormField key="code" label="Código">
              <TextField
                style={styles.code}
                value={code}
                onChangeText={text => setCode(text.replace(/\D/g, ''))}
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                maxLength={10}
                accessibilityLabel="Código"
              />
              </FormField>
              <FormField label="Contraseña nueva" hint={`Mínimo ${MIN_PASSWORD} caracteres.`} error={error}>
                <TextField
                  icon="lock-outline"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="newPassword"
                  autoComplete="new-password"
                  accessibilityLabel="Contraseña nueva"
                  right={
                    <TouchableOpacity
                      onPress={() => setShowPassword(!showPassword)}
                      hitSlop={12}
                      accessibilityRole="button"
                      accessibilityLabel={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                      <MaterialCommunityIcons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.textMuted} />
                    </TouchableOpacity>
                  }
                />
              </FormField>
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
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: valley.papel },
  scroll: { paddingBottom: 48 },
  content: { paddingHorizontal: 20, paddingTop: 22 },
  title: { fontSize: 28, lineHeight: 30, fontWeight: '800', color: valley.tinta },
  text: { fontSize: 16, lineHeight: 23, color: '#33413A', marginTop: 6, marginBottom: 20 },
  code: { fontSize: 24, letterSpacing: 6, fontWeight: '700' },
  button: { marginTop: 4 },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  linkText: { fontSize: 15, fontWeight: '700', color: valley.selva },
  linkOff: { color: '#5F6461' },
});
