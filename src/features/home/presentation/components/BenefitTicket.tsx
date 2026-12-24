import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { Establishment, Promotion } from '../../../establishments/domain/entities/establishment.entity';

const STUBS = [valley.maiz, valley.cielo, '#FF9BB9'];
const NOTCH = 16;

interface Props {
  establishment: Establishment;
  promotion?: Promotion;
  index: number;
  /** Color behind the ticket, for the notches. */
  background: string;
  onPress: () => void;
}

/** A business as a ticket: the offer on the paper, the picture on the stub. */
export const BenefitTicket: React.FC<Props> = ({ establishment, promotion, index, background, onPress }) => {
  const image = promotion?.imageUrl || establishment.imageUrl;
  const headline = promotion?.discount ? `${promotion.discount}%` : null;
  return (
    <TouchableOpacity style={styles.ticket} activeOpacity={0.85} onPress={onPress} accessibilityRole="button">
      <View style={styles.paper}>
        {establishment.isFeatured ? <Text style={styles.featured}>Destacado</Text> : null}
        {headline ? <Text style={styles.discount} numberOfLines={1}>{headline}</Text> : null}
        <Text style={[styles.name, !headline && styles.nameBig]} numberOfLines={headline ? 1 : 2}>{establishment.name}</Text>
        <Text style={styles.promo} numberOfLines={headline ? 1 : 2}>
          {(promotion?.title || establishment.description || establishment.address || 'Ver negocio').trim()}
        </Text>
      </View>
      <View style={[styles.stub, { backgroundColor: STUBS[index % STUBS.length] }]}>
        {image ? <Image source={{ uri: image }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : (
          <Text style={styles.initial}>{establishment.name.charAt(0).toUpperCase()}</Text>
        )}
      </View>
      <View style={[styles.notch, styles.notchTop, { backgroundColor: background }]} />
      <View style={[styles.notch, styles.notchBottom, { backgroundColor: background }]} />
    </TouchableOpacity>
  );
};

const STUB_WIDTH = 104;

const styles = StyleSheet.create({
  ticket: { width: 292, minHeight: 136, flexDirection: 'row', borderRadius: 6, overflow: 'hidden' },
  paper: { flex: 1, backgroundColor: '#FFFFFF', padding: 16, justifyContent: 'center' },
  featured: { fontSize: 12, fontWeight: '700', color: '#A3320F', marginBottom: 4 },
  discount: { fontSize: 46, lineHeight: 46, fontWeight: '800', color: valley.tinta, letterSpacing: -1.5 },
  name: { fontSize: 15, fontWeight: '700', color: valley.tinta },
  nameBig: { fontSize: 21, lineHeight: 22, fontWeight: '800', marginBottom: 4 },
  promo: { fontSize: 13, lineHeight: 17, color: '#4C5A53', marginTop: 1 },
  stub: { width: STUB_WIDTH, alignItems: 'center', justifyContent: 'center' },
  initial: { fontSize: 54, fontWeight: '800', color: valley.tinta },
  notch: { position: 'absolute', right: STUB_WIDTH - NOTCH / 2, width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2 },
  notchTop: { top: -NOTCH / 2 },
  notchBottom: { bottom: -NOTCH / 2 },
});
