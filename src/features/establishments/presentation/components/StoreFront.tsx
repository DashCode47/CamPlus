import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { Establishment, isPromotionAvailable } from '../../domain/entities/establishment.entity';
import { signFor } from '../../utils/benefit-look';

interface Props {
  place: Establishment;
  width: number;
  onPress: () => void;
}

/**
 * A business as a shop on the street: its painted sign, the shop window and the sidewalk.
 * Shows only what the database has (no invented rating, hours or distance).
 */
export const StoreFront: React.FC<Props> = ({ place, width, onPress }) => {
  const sign = signFor(place.id);
  const wide = place.isFeatured;
  const description = place.description?.replace(/\s+/g, ' ').trim();
  const address = place.address?.trim();
  const hasBenefit = (place.promotions || []).some(p => isPromotionAvailable(p));

  return (
    <TouchableOpacity
      style={[styles.shop, { width }]}
      onPress={onPress}
      activeOpacity={0.88}
      accessibilityRole="button"
      accessibilityLabel={[place.name, place.isFeatured && 'destacado', hasBenefit && 'con descuento', address].filter(Boolean).join(', ')}>
      <View style={[styles.sign, wide && styles.signWide, { backgroundColor: sign.color }]}>
        <Text style={[styles.name, wide && styles.nameWide, { color: sign.ink }]} numberOfLines={2}>{place.name}</Text>
      </View>
      <View style={[styles.window, wide && styles.windowWide]}>
        {place.imageUrl ? (
          <Image source={{ uri: place.imageUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        ) : (
          <MaterialCommunityIcons name="storefront" size={64} color="#9DB3A8" />
        )}
        {hasBenefit ? (
          <View style={styles.benefit}>
            <Text style={styles.benefitText}>Descuento</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.ground}>
        {wide ? <Text style={styles.featured}>Destacado</Text> : null}
        {description ? <Text style={styles.description} numberOfLines={2}>{description}</Text> : null}
        {address ? <Text style={styles.address} numberOfLines={1}>{address}</Text> : null}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  shop: { backgroundColor: '#FFFFFF', borderRadius: 4, borderTopRightRadius: 28, borderBottomRightRadius: 4, overflow: 'hidden' },
  // Two lines tall always, so the windows of a pair line up.
  sign: { minHeight: 64, justifyContent: 'center', paddingLeft: 12, paddingRight: 18, paddingVertical: 10 },
  signWide: { paddingLeft: 18 },
  name: { fontSize: 19, lineHeight: 20, fontWeight: '800', letterSpacing: -0.2 },
  nameWide: { fontSize: 28, lineHeight: 29, letterSpacing: -0.5 },
  window: { height: 118, backgroundColor: '#DCE8E1', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  windowWide: { height: 190 },
  benefit: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderTopRightRadius: 16,
    backgroundColor: valley.maiz,
  },
  benefitText: { fontSize: 13, fontWeight: '700', color: valley.noche },
  ground: { flex: 1, padding: 12, gap: 4 },
  featured: { fontSize: 13, fontWeight: '700', color: '#A3320F' },
  description: { fontSize: 14, lineHeight: 19, color: '#33413A' },
  address: { fontSize: 13, color: '#4C5A53' },
});
