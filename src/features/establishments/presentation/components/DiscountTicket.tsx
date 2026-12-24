import React, { useEffect, useRef } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { thud } from '../../../../core/utils/haptics';
import { Establishment, Promotion } from '../../domain/entities/establishment.entity';
import { offerOf, promotionLook, shortDate } from '../../utils/benefit-look';
import { NOTCH } from './Perforation';

const TEAR_MS = 260;
const STUB = 112;
const STRIP = 38;

interface Props {
  promotion: Promotion;
  establishment: Establishment;
  /** Color behind the ticket, seen through the notches. */
  background: string;
  onPress: () => void;
}

/** A running discount as a ticket. Touching it tears the stub off and opens how to use it. */
export const DiscountTicket: React.FC<Props> = ({ promotion, establishment, background, onPress }) => {
  const look = promotionLook(promotion.category);
  const { big, title } = offerOf(promotion);
  const until = shortDate(promotion.endDate);
  const image = establishment.imageUrl || promotion.imageUrl;
  const small = [establishment.address?.trim(), until ? `hasta el ${until}` : null].filter(Boolean).join(', ');

  const torn = useSharedValue(0);
  const reduced = useReducedMotion();
  const busy = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tear = () => {
    if (busy.current) {return;}
    thud();
    if (reduced) {
      onPress();
      return;
    }
    busy.current = true;
    torn.value = withTiming(1, { duration: TEAR_MS, easing: Easing.out(Easing.cubic) });
    timers.current = [
      setTimeout(onPress, TEAR_MS),
      // Whole again for when the student returns.
      setTimeout(() => { torn.value = 0; busy.current = false; }, TEAR_MS + 900),
    ];
  };

  const stubStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: torn.value * 7 }, { translateY: torn.value * 9 }, { rotate: `${torn.value * 8}deg` }],
  }));

  return (
    <Pressable
      style={styles.ticket}
      onPress={tear}
      accessibilityRole="button"
      accessibilityLabel={[big, title, establishment.name, small, establishment.isFeatured ? 'destacado' : null].filter(Boolean).join(', ')}
      accessibilityHint="Muestra cómo usarlo">
      <View style={styles.paper}>
        {establishment.isFeatured ? <Text style={styles.featured}>Destacado</Text> : null}
        {big ? <Text style={styles.big} numberOfLines={1} adjustsFontSizeToFit>{big}</Text> : null}
        {title ? <Text style={big ? styles.title : styles.titleBig} numberOfLines={big ? 2 : 4}>{title}</Text> : null}
        <Text style={styles.name} numberOfLines={2}>{establishment.name}</Text>
        {small ? <Text style={styles.small} numberOfLines={2}>{small}</Text> : null}
        <View style={[styles.notch, styles.paperTop, { backgroundColor: background }]} />
        <View style={[styles.notch, styles.paperBottom, { backgroundColor: background }]} />
      </View>

      <Animated.View style={[styles.stub, { backgroundColor: look.color }, stubStyle]}>
        <View style={styles.strip}>
          <View style={styles.useTurn}>
            <Text style={[styles.use, { color: look.ink }]} numberOfLines={1} maxFontSizeMultiplier={1}>Usar</Text>
          </View>
        </View>
        <View style={styles.picture}>
          {image ? (
            <Image source={{ uri: image }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          ) : (
            <MaterialCommunityIcons name={look.icon} size={52} color={look.ink} />
          )}
        </View>
        <View style={styles.dashes} pointerEvents="none">
          {Array.from({ length: 13 }, (_, i) => <View key={i} style={[styles.dash, { backgroundColor: look.ink }]} />)}
        </View>
        <View style={[styles.notch, styles.stubTop, { backgroundColor: background }]} />
        <View style={[styles.notch, styles.stubBottom, { backgroundColor: background }]} />
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  ticket: { flexDirection: 'row', minHeight: 172 },
  paper: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 18,
    paddingLeft: 18,
    paddingRight: 14,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 6,
    borderBottomLeftRadius: 6,
    overflow: 'hidden',
  },
  featured: { fontSize: 13, fontWeight: '700', color: '#A3320F', marginBottom: 6 },
  big: { fontSize: 68, lineHeight: 68, fontWeight: '800', color: valley.tinta, letterSpacing: -2.5 },
  title: { fontSize: 18, lineHeight: 20, fontWeight: '700', color: valley.tinta, marginBottom: 4 },
  titleBig: { fontSize: 25, lineHeight: 26, fontWeight: '800', color: valley.tinta, letterSpacing: -0.4, marginBottom: 8 },
  name: { fontSize: 16, fontWeight: '700', color: valley.tinta },
  small: { fontSize: 13, lineHeight: 18, color: '#4C5A53', marginTop: 2 },
  stub: {
    width: STUB,
    flexDirection: 'row',
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
    overflow: 'hidden',
    transformOrigin: 'left bottom',
  },
  strip: { width: STRIP, alignItems: 'center', justifyContent: 'center' },
  // The turn goes on the view: on the text itself it was sometimes lost.
  useTurn: { width: 90, transform: [{ rotate: '-90deg' }] },
  use: { textAlign: 'center', fontSize: 20, fontWeight: '800' },
  picture: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  dashes: { position: 'absolute', left: 0, top: NOTCH / 2 + 2, bottom: NOTCH / 2 + 2, justifyContent: 'space-between' },
  dash: { width: 2, height: 6, opacity: 0.45 },
  notch: { position: 'absolute', width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2 },
  paperTop: { top: -NOTCH / 2, right: -NOTCH / 2 },
  paperBottom: { bottom: -NOTCH / 2, right: -NOTCH / 2 },
  stubTop: { top: -NOTCH / 2, left: -NOTCH / 2 },
  stubBottom: { bottom: -NOTCH / 2, left: -NOTCH / 2 },
});
