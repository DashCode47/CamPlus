import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../config/colors';
import { Text } from './Text';

interface FormFieldProps {
  label: string;
  /** What is accepted, shown before anything goes wrong. The error replaces it. */
  hint?: string;
  error?: string | null;
  children: React.ReactNode;
}

/** Label above, field, and right below it the help or what to fix. */
export const FormField: React.FC<FormFieldProps> = ({ label, hint, error, children }) => (
  <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    {children}
    {error ? (
      <Text style={styles.error} accessibilityLiveRegion="polite" accessibilityRole="alert">{error}</Text>
    ) : hint ? (
      <Text style={styles.hint}>{hint}</Text>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  field: { marginBottom: 18 },
  label: { fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: 8 },
  hint: { fontSize: 13, lineHeight: 18, color: colors.textSecondary, marginTop: 6 },
  error: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: '#B42318', marginTop: 6 },
});
