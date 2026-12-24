import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { ProductCategory } from '../../domain/entities/product.entity';
import { categoryLook } from '../../utils/category-look';
import { ROOF_HEIGHT, houseFor } from '../../utils/house-art';
import { Awning, AWNING_HEIGHT } from './Awning';
import { PriceTag } from './PriceTag';

interface Props {
  id: string;
  title: string;
  price: string;
  category: ProductCategory | null;
  photo: string | null;
  seller: string;
}

const GOODS_WIDTH = 212;
const HOUSE_WIDTH = 268;

/** The listing as it will hang in Mercado: on its stall or, if it is a rental, as a house. */
export const ListingPreview: React.FC<Props> = ({ id, title, price, category, photo, seller }) => {
  const rental = category === 'HOUSING';
  const look = category ? categoryLook(category) : null;
  const house = houseFor(id, HOUSE_WIDTH);
  const width = rental ? HOUSE_WIDTH : GOODS_WIDTH;
  return (
    <View
      style={[styles.stall, { paddingTop: rental ? 8 : AWNING_HEIGHT + 14 }]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Así se verá tu anuncio: ${title}, ${price}`}>
      {rental ? (
        <Svg width={width} height={ROOF_HEIGHT}>
          <Path d={house.path} fill={house.roof} />
        </Svg>
      ) : null}
      <View style={[styles.card, { width }]}>
        <View style={[styles.picture, { height: rental ? 160 : 190, backgroundColor: rental ? house.wall : look?.color ?? '#D8E4DE' }]}>
          {photo ? (
            <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          ) : rental ? (
            <View style={styles.windows}>
              {[0, 1, 2].map(i => <View key={i} style={[styles.window, { backgroundColor: house.roof }]} />)}
            </View>
          ) : (
            <MaterialCommunityIcons name={look?.icon ?? 'shopping'} size={150} color={look?.ink ?? valley.selva} style={styles.icon} />
          )}
        </View>
        <PriceTag price={price} style={styles.price} />
        <View style={styles.info}>
          <Text style={[styles.title, rental && styles.titleRental]} numberOfLines={2}>{title}</Text>
          {rental ? null : <Text style={styles.seller} numberOfLines={1}>{seller}</Text>}
        </View>
      </View>
      {rental ? null : <Awning color={look?.color ?? valley.achiote} />}
    </View>
  );
};

const styles = StyleSheet.create({
  stall: { alignItems: 'center', paddingBottom: 18 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 4, borderBottomRightRadius: 28, overflow: 'hidden' },
  picture: { overflow: 'hidden' },
  icon: { position: 'absolute', right: -28, bottom: -18 },
  windows: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly', paddingHorizontal: 12 },
  window: { width: 54, height: 76, borderTopLeftRadius: 27, borderTopRightRadius: 27 },
  price: { marginTop: -20, marginLeft: 8 },
  info: { gap: 6, padding: 12, paddingTop: 8 },
  title: { fontSize: 15, lineHeight: 19, fontWeight: '700', color: valley.tinta },
  titleRental: { fontSize: 21, lineHeight: 23, fontWeight: '800', letterSpacing: -0.2 },
  seller: { fontSize: 13, color: '#4C5A53' },
});
