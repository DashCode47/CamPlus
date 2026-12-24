import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { KeyboardAvoidingView } from '../../../../components/ui/KeyboardAvoidingView';
import { Modal } from '../../../../components/ui/Modal';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DialogHost } from '../../../../components/Dialog';
import { colors } from '../../../../config/colors';

interface Props {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

/** Simple bottom sheet, for menus and short choices. */
export const BottomSheet: React.FC<Props> = ({ visible, onClose, children }) => {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.flex}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.handle} />
          {children}
        </View>
      </KeyboardAvoidingView>
      <DialogHost active={visible} />
    </Modal>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(4,19,12,0.5)' },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 48,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: '#DDE3DF', marginBottom: 14 },
});
