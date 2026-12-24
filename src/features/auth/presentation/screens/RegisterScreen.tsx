import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../store/auth.store';
import { AuthStackParamList } from '../../../../navigation/types';
import { colors } from '../../../../config/colors';
import { CAREER_LIST } from '../../../../types/career.types';
import { remoteConfig } from '../../../../services/remote-config';
import { productAnalytics } from '../../../../services/product-analytics';
import { describeDomains, isEmailInDomains } from '../../../../core/utils/email-domain';
import { MIN_PASSWORD, isEmailShaped } from '../../../../core/utils/auth-message';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { Button } from '../../../../components/ui/Button';
import { FormField } from '../../../../components/ui/FormField';
import { Text } from '../../../../components/ui/Text';
import { TextField } from '../../../../components/ui/TextField';

type Navigation = NativeStackNavigationProp<AuthStackParamList, 'Register'>;
type Errors = Partial<Record<'name' | 'email' | 'password' | 'career' | 'terms' | 'form', string>>;

const plain = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Only what an account needs: name, email, password and career. Interests are
 * asked in the setup that follows, and gender lives in the profile.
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
  const [careerSearch, setCareerSearch] = useState('');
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
        <ScreenHeader title="Confirma tu correo" onBack={() => { setConfirming(false); setNotice(null); }} />
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
          <View style={styles.bigIcon}>
            <MaterialCommunityIcons name="email-check-outline" size={40} color={colors.primary} />
          </View>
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

  const careers = CAREER_LIST.filter(c => plain(c).includes(plain(careerSearch.trim())));
  const closeCareers = () => { setCareerOpen(false); setCareerSearch(''); };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Crea tu cuenta" onBack={() => navigation.navigate('Login')} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled">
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
                color={errors.terms ? '#B42318' : colors.primary}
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
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={careerOpen} transparent animationType="slide" onRequestClose={closeCareers}>
        <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Elige tu carrera</Text>
              <TouchableOpacity onPress={closeCareers} hitSlop={10} accessibilityRole="button" accessibilityLabel="Cerrar">
                <MaterialCommunityIcons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <TextField
              icon="magnify"
              placeholder="Buscar carrera"
              value={careerSearch}
              onChangeText={setCareerSearch}
              autoCorrect={false}
            />
            <ScrollView keyboardShouldPersistTaps="handled" style={styles.careers}>
              {careers.map(option => (
                <TouchableOpacity
                  key={option}
                  style={styles.option}
                  accessibilityRole="button"
                  accessibilityState={{ selected: option === career }}
                  onPress={() => { setCareer(option); clear('career'); closeCareers(); }}>
                  <Text style={[styles.optionText, option === career && styles.optionSelected]}>{option}</Text>
                  {option === career ? <MaterialCommunityIcons name="check" size={22} color={colors.primary} /> : null}
                </TouchableOpacity>
              ))}
              {careers.length === 0 ? <Text style={styles.noCareers}>No encontramos esa carrera</Text> : null}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F8F7' },
  flex: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 12 },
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
  link: { color: colors.primary, fontWeight: '700' },
  error: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: '#B42318', marginTop: 8 },
  submit: { marginTop: 22 },
  loginRow: { alignItems: 'center', paddingVertical: 18 },
  loginText: { fontSize: 14, color: colors.text },

  bigIcon: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: `${colors.primary}14`,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    marginBottom: 20,
  },
  title: { fontSize: 24, fontWeight: '700', color: colors.primaryDark },
  text: { fontSize: 15, lineHeight: 22, color: colors.textSecondary, marginTop: 8, marginBottom: 24 },
  notice: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: colors.text, marginBottom: 16 },
  second: { marginTop: 12 },

  overlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'flex-end' },
  sheet: {
    height: '80%',
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
  },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  sheetTitle: { fontSize: 20, fontWeight: '700', color: colors.primaryDark },
  careers: { marginTop: 8 },
  option: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 52,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF1EF',
  },
  optionText: { flex: 1, fontSize: 16, color: colors.text },
  optionSelected: { color: colors.primary, fontWeight: '700' },
  noCareers: { fontSize: 14, color: colors.textMuted, textAlign: 'center', padding: 24 },
});
