import React from 'react';
import { StyleSheet, TextInputProps, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../config/colors';
import { TextInput } from './Text';

interface TextFieldProps extends TextInputProps {
  icon?: string;
  /** Red border: something in this field needs fixing. */
  invalid?: boolean;
  /** Button inside the field, at the end (e.g. show the password). */
  right?: React.ReactNode;
}

/** White bordered field; grows with its text when `multiline`. Its label goes above it. */
export const TextField: React.FC<TextFieldProps> = ({ icon, invalid, right, multiline, style, ...props }) => (
  <View style={[styles.box, multiline && styles.boxMultiline, invalid && styles.boxInvalid]}>
    {icon ? <MaterialCommunityIcons name={icon} size={22} color={colors.textMuted} /> : null}
    <TextInput
      {...props}
      multiline={multiline}
      textAlignVertical={multiline ? 'top' : 'center'}
      style={[styles.input, multiline && styles.inputMultiline, style]}
    />
    {right}
  </View>
);

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  boxInvalid: { borderColor: '#B42318', borderWidth: 1.5 },
  boxMultiline: { alignItems: 'flex-start', paddingVertical: 14, minHeight: 144 },
  input: { flex: 1, fontSize: 16, color: colors.text, paddingVertical: 12 },
  inputMultiline: { paddingVertical: 0, minHeight: 112 },
});
