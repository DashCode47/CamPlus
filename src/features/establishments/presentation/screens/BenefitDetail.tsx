import React, { useState } from 'react';
import { Image, ScrollView, StatusBar, StyleSheet, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BenefitsStackParamList } from '../../../../navigation/types';
import { valley } from '../../../../config/colors';
import { useHideNavbar } from '../../../../hooks/useHideNavbar';
import { Establishment, Promotion } from '../../domain/entities/establishment.entity';
import EstablishmentModal from '../components/EstablishmentModal';
import { Perforation } from '../components/Perforation';
import { Button } from '../../../../components/ui/Button';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { Text } from '../../../../components/ui/Text';
import { isPhoneNumber, openWhatsApp } from '../../../../core/utils/monetization';
import { offerOf, promotionLook, shortDate, signFor } from '../../utils/benefit-look';
import { BENEFITS_BACKGROUND } from './BenefitsList';
import { showDialog } from '../../../../components/Dialog';

interface RouteParams {
  data: {
    promotion: Promotion;
    establishment: Establishment;
  };
}

const HERO_HEIGHT = 320;

/** The ticket, whole: what it gives, how to use it, its conditions and where. */
const BenefitDetail = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<BenefitsStackParamList, 'BenefitDetails'>>();
  const navigation = useNavigation();
  const { data } = (route.params || {}) as RouteParams;
  const promotion = data?.promotion;
  const establishment = data?.establishment;
  const [showEstablishmentModal, setShowEstablishmentModal] = useState(false);

  useHideNavbar(true);

  if (!establishment) {
    return (
      <View style={[styles.container, styles.missing]}>
        <EmptyState
          icon="ticket-percent-outline"
          title="Este descuento ya no está disponible"
          action={{ label: 'Volver', onPress: () => navigation.goBack() }}
          style={styles.missingPaper}
        />
      </View>
    );
  }

  const look = promotionLook(promotion?.category);
  const sign = signFor(establishment.id);
  const { big, title } = promotion ? offerOf(promotion) : { big: null, title: establishment.name };
  const until = shortDate(promotion?.endDate);
  const image = establishment.imageUrl || promotion?.imageUrl;
  const canAsk = !!promotion && isPhoneNumber(establishment.phone);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <ScrollView
        showsVerticalScrollIndicator={false}
        bounces={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + (canAsk ? 120 : 32) }}>
        <View style={[styles.hero, { backgroundColor: look.color }]}>
          {image ? (
            <Image source={{ uri: image }} style={styles.photo} resizeMode="cover" />
          ) : (
            <MaterialCommunityIcons name={look.icon} size={280} color={look.ink} style={styles.heroIcon} />
          )}
        </View>

        <View style={styles.ticket}>
          <View style={[styles.part, styles.first]}>
            {promotion ? (
              <View style={styles.facts}>
                <Text style={[styles.category, { backgroundColor: look.color, color: look.ink }]}>{look.label}</Text>
                {until ? <Text style={styles.until}>Vence el {until}</Text> : null}
              </View>
            ) : null}
            {big ? <Text style={styles.big} numberOfLines={1} adjustsFontSizeToFit>{big}</Text> : null}
            {title ? <Text style={styles.title} accessibilityRole="header">{title}</Text> : null}
            {promotion?.description?.trim() ? <Text style={styles.text}>{promotion.description.trim()}</Text> : null}
          </View>

          {promotion ? (
            <>
              <Perforation background={BENEFITS_BACKGROUND} />
              <View style={[styles.part, styles.last]}>
                <Text style={styles.heading}>Cómo usarlo</Text>
                <Text style={styles.text}>
                  {promotion.howToUse
                    ?? `Antes de pagar, pregunta en ${establishment.name} por esta promoción de CamPlus y muéstrales esta pantalla.`}
                </Text>
                <Text style={[styles.heading, styles.headingNext]}>Condiciones</Text>
                <Text style={styles.text}>
                  {promotion.conditions ?? 'Además de lo que dice arriba, el negocio no indicó otras condiciones. Confírmalas antes de comprar.'}
                </Text>
              </View>
            </>
          ) : null}
        </View>

        <Text style={styles.where}>Dónde</Text>
        <TouchableOpacity
          style={styles.place}
          onPress={() => setShowEstablishmentModal(true)}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={['Ver', establishment.name, establishment.address].filter(Boolean).join(', ')}>
          <View style={[styles.placePhoto, { backgroundColor: sign.color }]}>
            {establishment.imageUrl ? (
              <Image source={{ uri: establishment.imageUrl }} style={styles.photo} resizeMode="cover" />
            ) : (
              <Text style={[styles.placeInitial, { color: sign.ink }]}>{establishment.name.trim().charAt(0).toUpperCase()}</Text>
            )}
          </View>
          <View style={styles.placeInfo}>
            <Text style={styles.placeName} numberOfLines={2}>{establishment.name}</Text>
            {establishment.address ? <Text style={styles.placeAddress} numberOfLines={2}>{establishment.address.trim()}</Text> : null}
          </View>
          <MaterialCommunityIcons name="arrow-right" size={22} color={valley.selva} />
        </TouchableOpacity>
      </ScrollView>

      {/* Outside the scroll, so there is always a way back. */}
      <TouchableOpacity
        style={[styles.back, { top: insets.top + 12 }]}
        onPress={() => navigation.goBack()}
        accessibilityRole="button"
        accessibilityLabel="Volver">
        <MaterialCommunityIcons name="arrow-left" size={22} color="#FFFFFF" />
      </TouchableOpacity>

      {canAsk ? (
        <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
          <Button
            label="Preguntar por WhatsApp"
            icon="whatsapp"
            onPress={() =>
              openWhatsApp(establishment.phone, `Hola, vi en CamPlus la promoción "${promotion.title}". ¿Cómo puedo usarla?`)
                .catch(() => showDialog('No se pudo abrir WhatsApp', `Su número es ${establishment.phone}.`))
            }
          />
        </View>
      ) : null}

      <EstablishmentModal
        visible={showEstablishmentModal}
        onClose={() => setShowEstablishmentModal(false)}
        establishment={establishment}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BENEFITS_BACKGROUND },
  missing: { justifyContent: 'center', padding: 20 },
  missingPaper: { backgroundColor: '#FFFFFF', borderRadius: 6, borderTopRightRadius: 48 },
  hero: { height: HERO_HEIGHT, overflow: 'hidden' },
  heroIcon: { position: 'absolute', right: -40, bottom: -20 },
  photo: { width: '100%', height: '100%' },
  ticket: { marginHorizontal: 20, marginTop: -72 },
  part: { backgroundColor: '#FFFFFF', paddingHorizontal: 20 },
  first: { paddingTop: 20, paddingBottom: 14, gap: 10, borderTopLeftRadius: 6, borderTopRightRadius: 48 },
  last: { paddingTop: 12, paddingBottom: 24, borderBottomLeftRadius: 6, borderBottomRightRadius: 6 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, paddingRight: 28 },
  category: { fontSize: 14, fontWeight: '700', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 4, overflow: 'hidden' },
  until: { fontSize: 14, fontWeight: '600', color: '#4C5A53' },
  big: { fontSize: 104, lineHeight: 104, fontWeight: '800', color: valley.tinta, letterSpacing: -4 },
  title: { fontSize: 32, lineHeight: 33, fontWeight: '800', color: valley.tinta, letterSpacing: -0.5 },
  text: { fontSize: 16, lineHeight: 24, color: '#33413A' },
  heading: { fontSize: 22, fontWeight: '800', color: valley.tinta, marginBottom: 6 },
  headingNext: { marginTop: 20 },
  where: { fontSize: 26, fontWeight: '800', color: valley.tinta, letterSpacing: -0.3, marginTop: 28, marginBottom: 12, marginHorizontal: 20 },
  place: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginHorizontal: 20,
    paddingRight: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 4,
    borderTopRightRadius: 34,
    overflow: 'hidden',
  },
  placePhoto: { width: 88, height: 88, alignItems: 'center', justifyContent: 'center' },
  placeInitial: { fontSize: 38, fontWeight: '800' },
  placeInfo: { flex: 1, paddingVertical: 10 },
  placeName: { fontSize: 19, lineHeight: 21, fontWeight: '800', color: valley.tinta },
  placeAddress: { fontSize: 14, lineHeight: 19, color: '#4C5A53', marginTop: 2 },
  back: {
    position: 'absolute',
    left: 16,
    width: 44,
    height: 44,
    borderRadius: 6,
    borderTopRightRadius: 22,
    backgroundColor: valley.tinta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 20, paddingTop: 14, backgroundColor: '#FFFFFF' },
});

export default BenefitDetail;
