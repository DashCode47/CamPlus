import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StatusBar, StyleSheet, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { HorizontalIcon } from '../../../../assets/svg/HorizontalIcon';
import { Button } from '../../../../components/ui/Button';
import { FormField } from '../../../../components/ui/FormField';
import { Text } from '../../../../components/ui/Text';
import { TextField } from '../../../../components/ui/TextField';
import { colors, valley } from '../../../../config/colors';
import { AuthStackParamList } from '../../../../navigation/types';
import { Hummingbird } from '../../../home/valley/Hummingbird';
import { ValleyBand } from '../../../home/valley/ValleyBand';
import { INK_LIGHT, SCENE_WIDTH, SUNSET, hourOf, inkAt } from '../../../home/valley/valley-scene';
import { useAuthStore } from '../store/auth.store';
import { showDialog } from '../../../../components/Dialog';

type LoginScreenNavigationProp = NativeStackNavigationProp<AuthStackParamList, 'Login'>;

/** Part of the valley that shows above the form (scene points). */
const TOP = 46;
const BOTTOM = 452;

export const LoginScreen = () => {
  const insets = useSafeAreaInsets();
  const [hour] = useState(() => hourOf(new Date()));
  const ink = inkAt(hour);
  const barStyle = ink === INK_LIGHT ? 'light-content' : 'dark-content';
  // Coming from the splash or the welcome, iOS keeps their white icons: ask again once they are gone.
  useEffect(() => {
    const timer = setTimeout(() => StatusBar.setBarStyle(barStyle, true), 600);
    return () => clearTimeout(timer);
  }, [barStyle]);
  const { width } = useWindowDimensions();
  const scale = width / SCENE_WIDTH;
  const asleep = hour < 5 || hour > SUNSET;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { login, isLoading } = useAuthStore();
  const navigation = useNavigation<LoginScreenNavigationProp>();

  const handleLogin = async () => {
    if (!email || !password) {
      showDialog('Faltan datos', 'Escribe tu correo y tu contraseña.');
      return;
    }

    try {
      await login({ email, password });
      // Navigation will be handled automatically by AuthContext's onAuthStateChange
    } catch (error: any) {
      showDialog('No pudimos iniciar sesión', error.message);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle={barStyle} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
          bounces={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          <ValleyBand top={TOP} bottom={BOTTOM} hour={hour}>
            <Hummingbird
              size={104 * scale}
              x={(asleep ? 250 : 104) * scale}
              y={((asleep ? 360 : 282) - TOP) * scale}
              flip={!asleep}
              resting={asleep}
              paused={false}
            />
            <View style={[styles.hero, { paddingTop: insets.top + 12 }]} pointerEvents="none">
              <HorizontalIcon width={124} height={25} color={ink} />
              <Text style={[styles.title, { color: ink }]} accessibilityRole="header">Hola de nuevo</Text>
            </View>
          </ValleyBand>

          <View style={styles.form}>
            <FormField label="Correo">
              <TextField
                icon="email-outline"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                keyboardType="email-address"
                textContentType="username"
                accessibilityLabel="Correo"
              />
            </FormField>
            <FormField label="Contraseña">
              <TextField
                icon="lock-outline"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="current-password"
                textContentType="password"
                accessibilityLabel="Contraseña"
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

            <Button label="Iniciar sesión" onPress={handleLogin} loading={isLoading} />

            <View style={styles.links}>
              <TouchableOpacity
                style={styles.linkRow}
                onPress={() => navigation.navigate('ForgotPassword', { email: email.trim() })}
                accessibilityRole="button">
                <Text style={styles.link}>¿Olvidaste la contraseña?</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.linkRow} onPress={() => navigation.navigate('Register')} accessibilityRole="button">
                <Text style={styles.linkText}>¿No tienes cuenta? <Text style={styles.link}>Regístrate</Text></Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: valley.papel },
  flex: { flex: 1 },
  hero: { paddingHorizontal: 22, gap: 12 },
  title: { fontSize: 42, lineHeight: 43, fontWeight: '800', letterSpacing: -1 },
  form: { marginTop: -44, paddingTop: 26, paddingHorizontal: 22, borderTopRightRadius: 64, backgroundColor: valley.papel },
  links: { marginTop: 10 },
  linkRow: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  link: { fontSize: 15, fontWeight: '700', color: valley.selva },
  linkText: { fontSize: 15, color: valley.tinta },
});
