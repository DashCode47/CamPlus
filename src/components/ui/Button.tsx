import React from 'react';
import { ActivityIndicator, StyleProp, StyleSheet, TouchableOpacity, View, ViewStyle } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors, valley } from '../../config/colors';
import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'danger';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: string;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

const FOREGROUND: Record<Variant, string> = {
  primary: colors.white,
  secondary: valley.selva,
  danger: colors.white,
};

/** The app's button: green to go ahead, outlined for the alternative, red to delete. */
export const Button: React.FC<ButtonProps> = ({
  label, onPress, variant = 'primary', icon, loading = false, disabled = false, style,
}) => {
  const color = FOREGROUND[variant];
  return (
    <TouchableOpacity
      style={[styles.button, styles[variant], disabled && !loading && styles.disabled, style]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}>
      {loading ? (
        <ActivityIndicator color={color} />
      ) : (
        <View style={styles.content}>
          {icon ? <MaterialCommunityIcons name={icon} size={20} color={color} /> : null}
          <Text style={[styles.label, { color }]}>{label}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 6,
    borderTopRightRadius: 24,
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: valley.selva },
  secondary: { backgroundColor: colors.white, borderColor: valley.selva },
  danger: { backgroundColor: '#C62F22' },
  disabled: { opacity: 0.5 },
  content: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontSize: 16, fontWeight: '700', textAlign: 'center', flexShrink: 1 },
});
