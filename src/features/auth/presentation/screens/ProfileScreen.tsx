import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StatusBar, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Modal } from '../../../../components/ui/Modal';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { LoadError } from '../../../../components/LoadError';
import { HeaderButton, ScreenHeader } from '../../../../components/ScreenHeader';
import { Button } from '../../../../components/ui/Button';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { globalStyles } from '../../../../config/globalStyles';
import { interestIcon } from '../../../../config/interests';
import { useAuth } from '../../../../contexts/AuthContext';
import { HomeStackParamList } from '../../../../navigation/types';
import { ValleyBand } from '../../../home/valley/ValleyBand';
import { hourOf } from '../../../home/valley/valley-scene';
import { Avatar } from '../../../trips/presentation/components/Avatar';
import { EditProfileModal } from '../components/EditProfileModal';
import { useAuthStore } from '../store/auth.store';

const AVATAR = 124;
const DANGER = '#B42318';

export const ProfileScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const { logout } = useAuth();
  const { user: profile, isLoading, fetchCurrentUser } = useAuthStore();
  const [now] = useState(() => new Date());
  const [editing, setEditing] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const missing = !profile;

  useEffect(() => {
    if (missing) {fetchCurrentUser();}
  }, [missing, fetchCurrentUser]);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
      setLeaving(false);
    } finally {
      setSigningOut(false);
    }
  };

  if (!profile) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Mi perfil" onBack={() => navigation.goBack()} />
        {isLoading ? (
          <ActivityIndicator style={styles.loading} size="large" color={valley.selva} />
        ) : (
          <LoadError what="tu perfil" onRetry={fetchCurrentUser} />
        )}
      </View>
    );
  }

  const interests = profile.interests ?? [];
  const facts = [
    { label: 'Correo', value: profile.email },
    { label: 'Género', value: profile.gender || 'Sin especificar' },
    ...(profile.createdAt
      ? [{ label: 'En CamPlus desde', value: new Date(profile.createdAt).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }) }]
      : []),
  ];
  const links = [
    { icon: 'tag-outline', label: 'Mis publicaciones', open: () => navigation.navigate('MyListings') },
    { icon: 'bell-outline', label: 'Notificaciones', open: () => navigation.navigate('NotificationSettings') },
    { icon: 'account-cancel-outline', label: 'Personas bloqueadas', open: () => navigation.navigate('BlockedPeople') },
    { icon: 'file-document-outline', label: 'Términos y condiciones', open: () => navigation.navigate('Legal', { document: 'terms' }) },
    { icon: 'shield-lock-outline', label: 'Privacidad', open: () => navigation.navigate('Legal', { document: 'privacy' }) },
  ];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader
        title="Mi perfil"
        onBack={() => navigation.goBack()}
        right={<HeaderButton icon="pencil" accessibilityLabel="Editar perfil" onPress={() => setEditing(true)} />}
      />

      <ScrollView
        contentContainerStyle={{ paddingBottom: globalStyles.getBottomSafeArea(insets) + 16 }}
        showsVerticalScrollIndicator={false}>
        <ValleyBand top={162} bottom={346} hour={hourOf(now)} />

        <View style={styles.identity}>
          <View style={styles.photo}>
            <Avatar name={profile.name} url={profile.avatarUrl} size={AVATAR} />
          </View>
          <Text style={styles.name} accessibilityRole="header">{profile.name}</Text>
          <Text style={styles.career}>{profile.career || 'Estudiante'}</Text>
        </View>

        <View style={styles.facts}>
          {facts.map(({ label, value }) => (
            <View key={label} style={styles.fact} accessible accessibilityLabel={`${label}: ${value}`}>
              <Text style={styles.factLabel}>{label}</Text>
              <Text style={styles.factValue}>{value}</Text>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">Mis intereses</Text>
          {interests.length === 0 ? (
            <Text style={styles.none}>Todavía no eliges ninguno.</Text>
          ) : null}
          <View style={styles.interests}>
            {interests.map(interest => (
              <View key={interest} style={styles.interest}>
                <MaterialCommunityIcons name={interestIcon(interest)} size={18} color={valley.selva} />
                <Text style={styles.interestText}>{interest}</Text>
              </View>
            ))}
            <TouchableOpacity
              style={[styles.interest, styles.addInterest]}
              onPress={() => setEditing(true)}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Editar intereses">
              <MaterialCommunityIcons name={interests.length ? 'pencil' : 'plus'} size={18} color={valley.tinta} />
              <Text style={styles.interestText}>{interests.length ? 'Cambiar' : 'Elegir intereses'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.links}>
          {links.map(({ icon, label, open }, i) => (
            <TouchableOpacity
              key={label}
              style={[styles.link, i > 0 && styles.linkDivider]}
              onPress={open}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={label}>
              <MaterialCommunityIcons name={icon} size={22} color={valley.selva} />
              <Text style={styles.linkText}>{label}</Text>
              <MaterialCommunityIcons name="chevron-right" size={22} color="#4C5A53" />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.exits}>
          <Button label="Cerrar sesión" icon="logout" variant="secondary" onPress={() => setLeaving(true)} />
          <TouchableOpacity style={styles.delete} onPress={() => navigation.navigate('DeleteAccount')} accessibilityRole="button">
            <Text style={styles.deleteText}>Eliminar mi cuenta</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <EditProfileModal visible={editing} profile={profile} onClose={() => setEditing(false)} />

      <Modal visible={leaving} transparent animationType="slide" onRequestClose={() => setLeaving(false)}>
        <View style={styles.overlay}>
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
            <Text style={styles.sheetTitle} accessibilityRole="header">¿Cerrar sesión?</Text>
            <Text style={styles.sheetText}>Para volver a entrar necesitas tu correo y tu contraseña.</Text>
            <Button label="Cerrar sesión" variant="danger" onPress={handleLogout} loading={signingOut} />
            <Button label="Volver" variant="secondary" onPress={() => setLeaving(false)} disabled={signingOut} style={styles.back} />
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: valley.papel },
  loading: { marginTop: 80 },
  identity: { paddingHorizontal: 20, marginTop: -AVATAR / 2 - 6 },
  photo: { alignSelf: 'flex-start', padding: 6, borderRadius: AVATAR, backgroundColor: valley.papel },
  name: { fontSize: 38, lineHeight: 41, fontWeight: '800', color: valley.tinta, letterSpacing: -0.8, marginTop: 8 },
  career: { fontSize: 18, fontWeight: '600', color: valley.selva, marginTop: 2 },
  facts: {
    marginTop: 22,
    marginHorizontal: 20,
    padding: 20,
    gap: 14,
    borderRadius: 4,
    borderTopRightRadius: 48,
    backgroundColor: valley.selva,
  },
  fact: { paddingRight: 16 },
  factLabel: { fontSize: 14, color: '#CFE3D8' },
  factValue: { fontSize: 17, fontWeight: '600', color: '#FFFFFF', marginTop: 1 },
  section: { marginTop: 28, paddingHorizontal: 20 },
  sectionTitle: { fontSize: 26, fontWeight: '800', color: valley.tinta, letterSpacing: -0.3, marginBottom: 12 },
  none: { fontSize: 16, color: '#33413A', marginBottom: 12 },
  interests: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  interest: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: 4,
    borderTopRightRadius: 22,
    backgroundColor: '#FFFFFF',
  },
  addInterest: { backgroundColor: valley.maiz },
  interestText: { fontSize: 16, fontWeight: '600', color: valley.tinta },
  links: { marginTop: 28, marginHorizontal: 20, borderRadius: 4, borderTopRightRadius: 32, backgroundColor: '#FFFFFF' },
  link: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 58, paddingHorizontal: 16, paddingVertical: 12 },
  linkDivider: { borderTopWidth: 1, borderTopColor: '#EEF1EF' },
  linkText: { flex: 1, fontSize: 17, fontWeight: '600', color: valley.tinta },
  exits: { marginTop: 28, paddingHorizontal: 20 },
  delete: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  deleteText: { fontSize: 15, fontWeight: '700', color: DANGER },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(4,19,12,0.5)' },
  sheet: { padding: 20, paddingTop: 26, borderTopLeftRadius: 6, borderTopRightRadius: 48, backgroundColor: valley.papel },
  sheetTitle: { fontSize: 28, fontWeight: '800', color: valley.tinta, letterSpacing: -0.3, paddingRight: 24 },
  sheetText: { fontSize: 16, lineHeight: 22, color: '#33413A', marginTop: 6, marginBottom: 20 },
  back: { marginTop: 10 },
});
