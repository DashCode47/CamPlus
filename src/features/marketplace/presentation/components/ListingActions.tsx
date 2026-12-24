import React from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { valley } from '../../../../config/colors';
import { tick } from '../../../../core/utils/haptics';

/** Bookmark on the corner of a listing's picture. */
export const SaveButton: React.FC<{ title: string; saved: boolean; onPress: () => void }> = ({ title, saved, onPress }) => (
  <TouchableOpacity
    style={[styles.save, saved && styles.saved]}
    onPress={() => { tick(); onPress(); }}
    hitSlop={{ top: 4, bottom: 6, left: 6, right: 4 }}
    accessibilityRole="button"
    accessibilityLabel={`${saved ? 'Quitar de guardados' : 'Guardar'}: ${title}`}>
    <MaterialCommunityIcons name={saved ? 'bookmark' : 'bookmark-outline'} size={21} color={saved ? valley.noche : '#FFFFFF'} />
  </TouchableOpacity>
);

export const ContactButton: React.FC<{ title: string; onPress: () => void }> = ({ title, onPress }) => (
  <TouchableOpacity
    style={styles.contact}
    onPress={onPress}
    hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
    accessibilityRole="button"
    accessibilityLabel={`Contactar por ${title}`}>
    <MaterialCommunityIcons name="whatsapp" size={21} color="#FFFFFF" />
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  save: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 40,
    height: 40,
    borderBottomLeftRadius: 20,
    backgroundColor: valley.tinta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saved: { backgroundColor: valley.maiz },
  contact: {
    width: 40,
    height: 40,
    borderRadius: 4,
    borderTopRightRadius: 20,
    backgroundColor: valley.selva,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
