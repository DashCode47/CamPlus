import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { KeyboardAvoidingView } from '../../../../components/ui/KeyboardAvoidingView';
import { Modal } from '../../../../components/ui/Modal';
import { launchImageLibrary } from 'react-native-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Button } from '../../../../components/ui/Button';
import { ChoiceChip } from '../../../../components/ui/ChoiceChip';
import { FormField } from '../../../../components/ui/FormField';
import { Text } from '../../../../components/ui/Text';
import { TextField } from '../../../../components/ui/TextField';
import { colors, valley } from '../../../../config/colors';
import { AVAILABLE_INTERESTS, interestIcon } from '../../../../config/interests';
import { Avatar } from '../../../trips/presentation/components/Avatar';
import { AuthUser } from '../../domain/entities/auth_user.entity';
import { useAuthStore } from '../store/auth.store';
import { CareerPicker } from './CareerPicker';
import { DialogHost, showDialog } from '../../../../components/Dialog';

interface Props {
  visible: boolean;
  profile: AuthUser;
  onClose: () => void;
}

const GENDERS = ['Masculino', 'Femenino', 'Otro'];

export const EditProfileModal: React.FC<Props> = ({ visible, profile, onClose }) => {
  const insets = useSafeAreaInsets();
  const { updateProfile, updateAvatar } = useAuthStore();
  const [name, setName] = useState('');
  const [career, setCareer] = useState('');
  const [gender, setGender] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [photo, setPhoto] = useState<{ uri: string; base64: string; fileExt: string } | null>(null);
  const [careerOpen, setCareerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);

  // Only on opening: saving the photo updates the profile while the form is still up.
  useEffect(() => {
    if (!visible) {return;}
    const current = useAuthStore.getState().user;
    setName(current?.name || '');
    setCareer(current?.career || '');
    setGender(current?.gender || '');
    setInterests(current?.interests || []);
    setPhoto(null);
    setNameError(null);
  }, [visible]);

  const pickPhoto = () => {
    launchImageLibrary({ mediaType: 'photo', quality: 0.8, includeBase64: true }, response => {
      const asset = response.assets?.[0];
      if (response.didCancel || response.errorCode || !asset?.uri || !asset.base64) {return;}
      setPhoto({ uri: asset.uri, base64: asset.base64, fileExt: asset.uri.split('.').pop()?.split('?')[0] || 'jpg' });
    });
  };

  const toggleInterest = (interest: string) =>
    setInterests(prev => (prev.includes(interest) ? prev.filter(i => i !== interest) : [...prev, interest]));

  const handleSave = async () => {
    if (!name.trim()) {
      setNameError('Escribe tu nombre.');
      return;
    }
    setSaving(true);
    try {
      if (photo) {
        await updateAvatar({ base64: photo.base64, fileExt: photo.fileExt });
        setPhoto(null);
      }
      await updateProfile({ name: name.trim(), career, gender, interests });
      onClose();
    } catch (error) {
      console.error('Error updating profile:', error);
      showDialog('No pudimos guardar tu perfil', 'Revisa tu conexión e intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  // Interests saved before the list changed can still be removed.
  const options = Array.from(new Set([...AVAILABLE_INTERESTS, ...interests]));

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title} accessibilityRole="header">Editar perfil</Text>
            <TouchableOpacity style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar">
              <MaterialCommunityIcons name="close" size={24} color={valley.tinta} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
            <TouchableOpacity style={styles.photo} onPress={pickPhoto} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel="Cambiar foto">
              <Avatar name={name} url={photo?.uri ?? profile.avatarUrl} size={84} />
              <View style={styles.photoAction}>
                <MaterialCommunityIcons name="camera" size={20} color={valley.tinta} />
                <Text style={styles.photoText}>Cambiar foto</Text>
              </View>
            </TouchableOpacity>

            <FormField label="Nombre completo" error={nameError}>
              <TextField
                value={name}
                onChangeText={value => { setName(value); setNameError(null); }}
                placeholder="Tu nombre"
                accessibilityLabel="Nombre completo"
              />
            </FormField>

            <FormField label="Carrera">
              <TouchableOpacity
                style={styles.select}
                onPress={() => setCareerOpen(true)}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={`Carrera: ${career || 'sin elegir'}`}>
                <Text style={[styles.selectText, !career && styles.placeholder]}>{career || 'Elige tu carrera'}</Text>
                <MaterialCommunityIcons name="chevron-down" size={24} color={valley.selva} />
              </TouchableOpacity>
            </FormField>

            <FormField label="Género">
              <View style={styles.chips}>
                {GENDERS.map(g => <ChoiceChip key={g} label={g} selected={gender === g} onPress={() => setGender(g)} />)}
              </View>
            </FormField>

            <FormField label="Intereses">
              <View style={styles.chips}>
                {options.map(interest => (
                  <ChoiceChip
                    key={interest}
                    label={interest}
                    icon={interestIcon(interest)}
                    selected={interests.includes(interest)}
                    onPress={() => toggleInterest(interest)}
                  />
                ))}
              </View>
            </FormField>
          </ScrollView>

          <View style={[styles.footer, { paddingBottom: insets.bottom + 8 }]}>
            <Button label="Guardar" onPress={handleSave} loading={saving} />
          </View>
        </View>
      </KeyboardAvoidingView>
      <CareerPicker visible={careerOpen} value={career} onPick={setCareer} onClose={() => setCareerOpen(false)} />
      <DialogHost active={visible} />
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(4,19,12,0.5)' },
  sheet: { height: '88%', paddingHorizontal: 20, borderTopLeftRadius: 6, borderTopRightRadius: 48, backgroundColor: valley.papel },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 18, paddingBottom: 12 },
  title: { fontSize: 28, fontWeight: '800', color: valley.tinta, letterSpacing: -0.3 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  content: { paddingBottom: 8 },
  photo: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 20 },
  photoAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: 4,
    borderTopRightRadius: 22,
    backgroundColor: valley.maiz,
  },
  photoText: { fontSize: 16, fontWeight: '700', color: valley.tinta },
  select: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FFFFFF',
  },
  selectText: { flex: 1, fontSize: 16, color: valley.tinta },
  placeholder: { color: '#5F6461' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  footer: { paddingTop: 12 },
});
