import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CareerPicker } from '../components/CareerPicker';
import { useAuthStore } from '../store/auth.store';
import { AuthStackParamList } from '../../../../navigation/types';
import { colors, valley } from '../../../../config/colors';
import { ValleyBand } from '../../../home/valley/ValleyBand';
import { stepHour, stepStops } from '../../../home/valley/valley-scene';
import { remoteConfig } from '../../../../services/remote-config';
import { productAnalytics } from '../../../../services/product-analytics';
import { describeDomains, isEmailInDomains } from '../../../../core/utils/email-domain';
import { MIN_PASSWORD, isEmailShaped } from '../../../../core/utils/auth-message';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { Button } from '../../../../components/ui/Button';
import { FormField } from '../../../../components/ui/FormField';
import { Text } from '../../../../components/ui/Text';
import { TextField } from '../../../../components/ui/TextField';

const STOPS = stepStops(5);
/** Before the first field is ready, the sun is about to come up. */
const SUNRISE = 6.3;

type Navigation = NativeStackNavigationProp<AuthStackParamList, 'Register'>;
type Errors = Partial<Record<'name' | 'email' | 'password' | 'career' | 'terms' | 'form', string>>;

/**
 * Only what an account needs: name, email, password and career. Interests are
 * asked in the setup that follows, and gender lives in the profile. Every field
 * that is ready moves the sun one stop.
 */
export const RegisterScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Navigation>();
  const { register, login, resendConfirmation, isLoading } = useAuthStore();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [career, setCareer] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [careerOpen, setCareerOpen] = useState(false);
  // The account exists but its email has to be confirmed before entering.
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  // Remote Config (allowed_email_domains): only these domains can sign up.
  const [domains, setDomains] = useState<string[]>([]);
  useEffect(() => {
    let alive = true;
    remoteConfig.whenReady().then(() => {
      if (alive) {setDomains(remoteConfig.allowedEmailDomains());}
    });
    return () => { alive = false; };
  }, []);

  /** Editing a field clears what was wrong with it. */
  const clear = (...fields: (keyof Errors)[]) =>
    setErrors(prev => {
      const next = { ...prev, form: undefined };
      fields.forEach(f => { next[f] = undefined; });
      return next;
    });

  const emailProblem = (): string | undefined => {
    if (!email.trim()) {return 'Escribe tu correo.';}
    if (!isEmailShaped(email)) {return 'Revisa el correo: parece incompleto.';}
    if (domains.length > 0 && !isEmailInDomains(email, domains)) {
      return `Usa un correo ${describeDomains(domains)}.`;
    }
    return undefined;
  };

  const passwordProblem = (): string | undefined => {
    if (!password) {return 'Escribe una contraseña.';}
    if (password.length < MIN_PASSWORD) {return `Le faltan caracteres: usa al menos ${MIN_PASSWORD}.`;}
    return undefined;
  };

  const handleRegister = async () => {
    const found: Errors = {
      name: name.trim() ? undefined : 'Escribe tu nombre.',
      email: emailProblem(),
      password: passwordProblem(),
      career: career ? undefined : 'Elige tu carrera.',
      terms: acceptTerms ? undefined : 'Para crear la cuenta tienes que aceptar los términos.',
    };
    setErrors(found);
    if (email.trim() && domains.length > 0 && isEmailShaped(email) && !isEmailInDomains(email, domains)) {
      productAnalytics.track('signup_blocked_domain');
    }
    if (Object.values(found).some(Boolean)) {return;}

    const outcome = await register({ name, email, password, career });
    if (outcome.status === 'failed') {
      setErrors({ [outcome.field ?? 'form']: outcome.message });
    } else if (outcome.status === 'confirmEmail') {
      setConfirming(true);
    }
    // Signed in: AuthContext opens the app.
  };

  const enter = async () => {
    setNotice(null);
    try {
      await login({ email, password });
    } catch (e: any) {
      setNotice(e.message);
    }
  };

  const resend = async () => {
    setResending(true);
    const problem = await resendConfirmation(email);
    setNotice(problem ?? 'Te lo enviamos otra vez. Mira también en correo no deseado.');
    setResending(false);
  };

  if (confirming) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <ScreenHeader title="Confirma tu correo" onBack={() => { setConfirming(false); setNotice(null); }} />
        <ValleyBand top={192} bottom={366} hour={stepHour(4, 5)} stops={STOPS} />
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
          <Text style={styles.title}>Tu cuenta está casi lista</Text>
          <Text style={styles.text}>
            Abre el enlace que enviamos a {email.trim()} y vuelve aquí para entrar. Si no lo ves, mira en correo no deseado.
          </Text>
          {notice ? <Text style={styles.notice} accessibilityLiveRegion="polite">{notice}</Text> : null}
          <Button label="Ya lo confirmé, entrar" onPress={enter} loading={isLoading} />
          <Button label="Reenviar correo" variant="secondary" onPress={resend} loading={resending} style={styles.second} />
        </ScrollView>
      </View>
    );
  }

  const ready = [!!name.trim(), !emailProblem(), !passwordProblem(), !!career, acceptTerms].filter(Boolean).length;
  const hour = ready ? stepHour(ready - 1, STOPS.length) : SUNRISE;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader title="Crea tu cuenta" onBack={() => navigation.navigate('Login')} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          keyboardShouldPersistTaps="handled">
          <ValleyBand top={192} bottom={366} hour={hour} stops={STOPS} />
          <View style={styles.content}>
          <FormField label="Nombre completo" error={errors.name}>
            <TextField
              icon="account-outline"
              value={name}
              onChangeText={t => { setName(t); clear('name'); }}
              invalid={!!errors.name}
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              maxLength={80}
              accessibilityLabel="Nombre completo"
            />
          </FormField>

          <FormField
            label="Correo"
            hint={domains.length > 0 ? `Usa un correo ${describeDomains(domains)}.` : 'Puede ser personal o institucional.'}
            error={errors.email}>
            <TextField
              icon="email-outline"
              value={email}
              onChangeText={t => { setEmail(t); clear('email'); }}
              onBlur={() => { if (email.trim()) {setErrors(prev => ({ ...prev, email: emailProblem() }));} }}
              invalid={!!errors.email}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
              textContentType="username"
              accessibilityLabel="Correo"
            />
          </FormField>

          <FormField label="Contraseña" hint={`Mínimo ${MIN_PASSWORD} caracteres.`} error={errors.password}>
            <TextField
              icon="lock-outline"
              value={password}
              onChangeText={t => { setPassword(t); clear('password'); }}
              onBlur={() => { if (password) {setErrors(prev => ({ ...prev, password: passwordProblem() }));} }}
              invalid={!!errors.password}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
              accessibilityLabel="Contraseña"
              right={
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  hitSlop={12}
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                  <MaterialCommunityIcons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={22}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>
              }
            />
          </FormField>

          <FormField label="Carrera" error={errors.career}>
            <TouchableOpacity
              style={[styles.select, !!errors.career && styles.selectInvalid]}
              onPress={() => setCareerOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={career ? `Carrera: ${career}` : 'Elegir carrera'}
              activeOpacity={0.7}>
              <MaterialCommunityIcons name="school-outline" size={22} color={colors.textMuted} />
              <Text style={[styles.selectText, !career && styles.placeholder]}>{career || 'Elige tu carrera'}</Text>
              <MaterialCommunityIcons name="chevron-down" size={24} color={colors.textMuted} />
            </TouchableOpacity>
          </FormField>

          <View style={styles.terms}>
            <TouchableOpacity
              onPress={() => { setAcceptTerms(!acceptTerms); clear('terms'); }}
              hitSlop={10}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: acceptTerms }}
              accessibilityLabel="Acepto los términos y la política de privacidad">
              <MaterialCommunityIcons
                name={acceptTerms ? 'checkbox-marked' : 'checkbox-blank-outline'}
                size={26}
                color={errors.terms ? '#B42318' : valley.selva}
              />
            </TouchableOpacity>
            <Text style={styles.termsText}>
              Acepto los{' '}
              <Text style={styles.link} accessibilityRole="link" onPress={() => navigation.navigate('Legal', { document: 'terms' })}>
                términos y condiciones
              </Text>
              {' '}y la{' '}
              <Text style={styles.link} accessibilityRole="link" onPress={() => navigation.navigate('Legal', { document: 'privacy' })}>
                política de privacidad
              </Text>
            </Text>
          </View>
          {errors.terms ? <Text style={styles.error}>{errors.terms}</Text> : null}
          {errors.form ? <Text style={styles.error} accessibilityLiveRegion="polite">{errors.form}</Text> : null}

          <Button label="Crear cuenta" onPress={handleRegister} loading={isLoading} style={styles.submit} />

          <TouchableOpacity
            style={styles.loginRow}
            onPress={() => navigation.navigate('Login')}
            accessibilityRole="button">
            <Text style={styles.loginText}>
              ¿Ya tienes cuenta? <Text style={styles.link}>Inicia sesión</Text>
            </Text>
          </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <CareerPicker visible={careerOpen} value={career} onPick={option => { setCareer(option); clear('career'); }} onClose={() => setCareerOpen(false)} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: valley.papel },
  flex: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 22 },
  select: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  selectInvalid: { borderColor: '#B42318', borderWidth: 1.5 },
  selectText: { flex: 1, fontSize: 16, color: colors.text },
  placeholder: { color: colors.textMuted },
  terms: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
  termsText: { flex: 1, fontSize: 14, lineHeight: 20, color: colors.text },
  link: { color: valley.selva, fontWeight: '700' },
  error: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: '#B42318', marginTop: 8 },
  submit: { marginTop: 22 },
  loginRow: { alignItems: 'center', paddingVertical: 18 },
  loginText: { fontSize: 14, color: colors.text },

  title: { fontSize: 28, lineHeight: 30, fontWeight: '800', color: valley.tinta },
  text: { fontSize: 15, lineHeight: 22, color: colors.textSecondary, marginTop: 8, marginBottom: 24 },
  notice: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: colors.text, marginBottom: 16 },
  second: { marginTop: 12 },
});
