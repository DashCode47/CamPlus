import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { cardSummary } from '../../../../core/utils/a11y';
import { stripChatFormatting } from '../../../../core/utils/chat-format';
import { formatListingPrice } from '../../../../core/utils/monetization';
import { Product } from '../../domain/entities/product.entity';
import { ROOF_HEIGHT, houseFor } from '../../utils/house-art';
import { ContactButton, SaveButton } from './ListingActions';
import { PriceTag } from './PriceTag';
import { useListing } from './useListing';

interface Props {
  product: Product;
  width: number;
  onPress: () => void;
}

/** A rental as a house on the street: a roof of its own over the picture. */
export const HouseCard: React.FC<Props> = ({ product, width, onPress }) => {
  const { isSaved, open, toggleSave, contact } = useListing(product, onPress);
  const house = houseFor(product.id, width);
  const price = formatListingPrice(product.price, true);
  const summary = stripChatFormatting(product.description ?? '').replace(/\s+/g, ' ').trim();
  return (
    <TouchableOpacity style={{ width }} onPress={open} accessible={false} activeOpacity={0.88}>
      <Svg width={width} height={ROOF_HEIGHT}>
        <Path d={house.path} fill={house.roof} />
      </Svg>
      <View style={[styles.wall, { backgroundColor: house.wall }]}>
        {product.imageUrl ? (
          <Image source={{ uri: product.imageUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        ) : (
          <View style={styles.windows}>
            {[0, 1, 2].map(i => <View key={i} style={[styles.window, { backgroundColor: house.roof }]} />)}
          </View>
        )}
        <SaveButton title={product.title} saved={isSaved} onPress={toggleSave} />
      </View>
      <View style={styles.ground}>
        <View style={styles.tagRow}>
          <PriceTag price={price} />
          {product.isFeatured ? <Text style={styles.featured}>Destacado</Text> : null}
        </View>
        <View style={styles.info}>
          <View
            style={styles.summary}
            {...cardSummary(`${product.title}, ${price}${product.isFeatured ? ', destacado' : ''}`, open)}>
            <Text style={styles.title} numberOfLines={2}>{product.title}</Text>
            {summary && summary !== product.title ? <Text style={styles.text} numberOfLines={2}>{summary}</Text> : null}
          </View>
          <ContactButton title={product.title} onPress={contact} />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  wall: { height: 190, overflow: 'hidden' },
  windows: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly', paddingHorizontal: 16 },
  window: { width: 62, height: 88, borderTopLeftRadius: 31, borderTopRightRadius: 31 },
  ground: { backgroundColor: '#FFFFFF', borderBottomLeftRadius: 4, borderBottomRightRadius: 28 },
  tagRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: -20, marginHorizontal: 12 },
  featured: { fontSize: 13, fontWeight: '700', color: '#A3320F', marginTop: 26 },
  info: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, padding: 16, paddingTop: 10 },
  summary: { flex: 1, gap: 4 },
  title: { fontSize: 21, lineHeight: 23, fontWeight: '800', color: valley.tinta, letterSpacing: -0.2 },
  text: { fontSize: 14, lineHeight: 19, color: '#4C5A53' },
});
