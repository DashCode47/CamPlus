import React, { useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { KeyboardAvoidingView } from '../../../../components/ui/KeyboardAvoidingView';
import { Modal } from '../../../../components/ui/Modal';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../../../../components/ui/Text';
import { TextField } from '../../../../components/ui/TextField';
import { colors, valley } from '../../../../config/colors';
import { CAREER_LIST } from '../../../../types/career.types';

interface Props {
  visible: boolean;
  value: string;
  onPick: (career: string) => void;
  onClose: () => void;
}

const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** The careers, with a search that ignores accents. */
export const CareerPicker: React.FC<Props> = ({ visible, value, onPick, onClose }) => {
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const careers = CAREER_LIST.filter(c => plain(c).includes(plain(search.trim())));
  const close = () => {
    setSearch('');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <KeyboardAvoidingView style={styles.overlay}>
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
          <View style={styles.header}>
            <Text style={styles.title}>Elige tu carrera</Text>
            <TouchableOpacity onPress={close} hitSlop={10} accessibilityRole="button" accessibilityLabel="Cerrar">
              <MaterialCommunityIcons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          <TextField icon="magnify" placeholder="Buscar carrera" value={search} onChangeText={setSearch} autoCorrect={false} />
          <ScrollView keyboardShouldPersistTaps="handled" style={styles.list}>
            {careers.map(option => (
              <TouchableOpacity
                key={option}
                style={styles.option}
                accessibilityRole="button"
                accessibilityState={{ selected: option === value }}
                onPress={() => { onPick(option); close(); }}>
                <Text style={[styles.optionText, option === value && styles.optionSelected]}>{option}</Text>
                {option === value ? <MaterialCommunityIcons name="check" size={22} color={valley.selva} /> : null}
              </TouchableOpacity>
            ))}
            {careers.length === 0 ? <Text style={styles.none}>No encontramos esa carrera</Text> : null}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(4,19,12,0.5)', justifyContent: 'flex-end' },
  sheet: { height: '80%', padding: 20, borderTopLeftRadius: 6, borderTopRightRadius: 48, backgroundColor: colors.white },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, paddingRight: 8 },
  title: { fontSize: 24, fontWeight: '800', color: valley.tinta },
  list: { marginTop: 8 },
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
  optionSelected: { color: valley.selva, fontWeight: '700' },
  none: { fontSize: 15, color: colors.textMuted, textAlign: 'center', padding: 24 },
});
