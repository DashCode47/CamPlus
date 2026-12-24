import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';

interface Props {
  name?: string;
  url?: string | null;
  size: number;
}

/** A person's photo, or their initial. */
export const Avatar: React.FC<Props> = ({ name, url, size }) => {
  const shape = { width: size, height: size, borderRadius: size / 2 };
  return url ? (
    <Image source={{ uri: url }} style={shape} />
  ) : (
    <View style={[styles.empty, shape]}>
      <Text style={[styles.initial, { fontSize: size * 0.45 }]} allowFontScaling={false}>
        {(name || '?').trim().charAt(0).toUpperCase()}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  empty: { backgroundColor: valley.maiz, alignItems: 'center', justifyContent: 'center' },
  initial: { fontWeight: '800', color: valley.noche },
});
