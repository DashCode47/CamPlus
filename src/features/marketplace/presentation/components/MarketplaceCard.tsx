import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { cardSummary } from '../../../../core/utils/a11y';
import { formatListingPrice } from '../../../../core/utils/monetization';
import { Product } from '../../domain/entities/product.entity';
import { categoryLook } from '../../utils/category-look';
import { ContactButton, SaveButton } from './ListingActions';
import { PriceTag } from './PriceTag';
import { useListing } from './useListing';

interface MarketplaceCardProps {
  product: Product;
  width: number;
  onPress: () => void;
}

/** A product on the stall: its picture, the price tied to it and who sells it. */
export const MarketplaceCard: React.FC<MarketplaceCardProps> = ({ product, width, onPress }) => {
  const { isSaved, open, toggleSave, contact } = useListing(product, onPress);
  const look = categoryLook(product.category);
  const price = formatListingPrice(product.price, product.category === 'HOUSING');
  const seller = product.author?.name?.trim().split(/\s+/)[0] || 'Estudiante';
  const wide = product.isFeatured;
  const height = wide ? width * 0.62 : width * 1.05;
  return (
    <TouchableOpacity style={[styles.card, { width }]} onPress={open} accessible={false} activeOpacity={0.88}>
      <View style={[styles.picture, { height, backgroundColor: look.color }]}>
        {product.imageUrl ? (
          <Image source={{ uri: product.imageUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        ) : (
          <MaterialCommunityIcons name={look.icon} size={height * 0.8} color={look.ink} style={[styles.icon, wide && styles.iconWide]} />
        )}
        <SaveButton title={product.title} saved={isSaved} onPress={toggleSave} />
      </View>
      <View style={styles.tagRow}>
        <PriceTag price={price} />
        {wide ? <Text style={styles.featured}>Destacado</Text> : null}
      </View>
      <View style={styles.info}>
        <View
          {...cardSummary(`${product.title}, ${price}, ${look.label}${wide ? ', destacado' : ''}. Vende ${seller}`, open)}>
          <Text style={[styles.title, wide && styles.titleWide]} numberOfLines={2}>{product.title}</Text>
        </View>
        <View style={styles.footer}>
          <Text style={styles.seller} numberOfLines={1}>{seller}</Text>
          <ContactButton title={product.title} onPress={contact} />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: '#FFFFFF', borderRadius: 4, borderBottomRightRadius: 28, overflow: 'hidden' },
  picture: { overflow: 'hidden' },
  icon: { position: 'absolute', right: '-14%', bottom: '-10%' },
  iconWide: { right: '6%', bottom: '-6%' },
  tagRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: -20, marginLeft: 8, marginRight: 8 },
  featured: { fontSize: 13, fontWeight: '700', color: '#A3320F', marginTop: 26 },
  info: { flex: 1, justifyContent: 'space-between', gap: 6, padding: 12, paddingTop: 8 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 15, lineHeight: 19, fontWeight: '700', color: valley.tinta },
  titleWide: { fontSize: 23, lineHeight: 25, fontWeight: '800', letterSpacing: -0.3 },
  seller: { flex: 1, fontSize: 13, color: '#4C5A53' },
});
