import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../config/colors';
import { Text } from './ui/Text';
import { Button } from './ui/Button';

interface LoadErrorProps {
  /** What failed, with its article: "los eventos". */
  what: string;
  onRetry: () => void;
  retrying?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Shown instead of the empty state when a list could not be loaded, so a
 * connection problem never reads as "there is nothing here".
 */
export const LoadError: React.FC<LoadErrorProps> = ({ what, onRetry, retrying = false, style }) => (
  <View style={[styles.container, style]} accessibilityRole="alert">
    <MaterialCommunityIcons name="wifi-off" size={44} color="#6B7280" />
    <Text style={styles.title}>No pudimos cargar {what}</Text>
    <Text style={styles.text}>Revisa tu conexión e intenta de nuevo.</Text>
    <Button label="Reintentar" icon="refresh" onPress={onRetry} loading={retrying} style={styles.button} />
  </View>
);

const styles = StyleSheet.create({
  container: { alignItems: 'center', paddingVertical: 40, paddingHorizontal: 24 },
  title: { fontSize: 18, fontWeight: '700', color: colors.primaryDark, textAlign: 'center', marginTop: 12 },
  text: { fontSize: 14, color: '#5F6461', textAlign: 'center', marginTop: 4 },
  button: { marginTop: 18, minWidth: 160 },
});
