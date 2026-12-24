import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Image,
  Linking,
} from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { EventStackParamList, HomeStackParamList } from '../../../../navigation/types';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors, valley } from '../../../../config/colors';
import { LoadError } from '../../../../components/LoadError';
import { useEstablishmentStore } from '../../../establishments/presentation/store/establishment.store';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { globalStyles } from '../../../../config/globalStyles';
import { navigationRef } from '../../../../navigation/RootNavigator';
import { BENEFIT_DETAILS, BENEFIT_STACK } from '../../../../config/constants';
import useHome from '../hooks/useHome';
import EstablishmentModal from '../../../establishments/presentation/components/EstablishmentModal';
import { Establishment, Promotion } from '../../../establishments/domain/entities/establishment.entity';
import { Banner } from '../../../marketing/domain/entities/banner.entity';
import { analytics } from '../../../../services/analytics.service';
import { productAnalytics } from '../../../../services/product-analytics';
import { useDigestScheduler } from '../../../notifications/presentation/hooks/useDigestScheduler';
import { ValleyHero } from '../../valley/ValleyHero';
import { INK_LIGHT, colorAt, hourOf, inkAt } from '../../valley/valley-scene';
import { BenefitTicket } from '../components/BenefitTicket';
import { isSetupDone } from '../../../onboarding/utils/setup-storage';
import { ConfessionsHighlight } from '../../../confessions/presentation/components/ConfessionsHighlight';
import { Text } from '../../../../components/ui/Text';

type NavigationProp = NativeStackNavigationProp<HomeStackParamList>;

const BANNER_WIDTH = 220;
const MAX_BENEFITS = 8;

const SectionHeader: React.FC<{ title: string; action?: string; onAction?: () => void }> = ({ title, action, onAction }) => (
  <View style={styles.sectionHeader}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {action && onAction ? (
      <TouchableOpacity onPress={onAction} hitSlop={8} style={styles.sectionAction}>
        <Text style={styles.sectionActionText}>{action}</Text>
        <MaterialCommunityIcons name="chevron-right" size={18} color={colors.primary} />
      </TouchableOpacity>
    ) : null}
  </View>
);

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();

  const {
    profile,
    getClosestEvent,
    fetchEstablishments,
    establishments,
    establishmentsLoading,
    fetchActiveBanners,
    banners,
  } = useHome();
  const benefitsError = useEstablishmentStore(state => state.error);
  const retryHome = () => {
    fetchEstablishments();
    getClosestEvent();
    fetchActiveBanners();
  };

  useDigestScheduler();

  const [showEstablishmentModal, setShowEstablishmentModal] = useState(false);
  const [selectedEstablishment, setSelectedEstablishment] = useState<Establishment | null>(null);

  useEffect(() => {
    fetchEstablishments();
    getClosestEvent();
    fetchActiveBanners();
  }, []);

  // First login on this device: show "Configura tu CamPlus" once.
  useEffect(() => {
    if (!profile?.id) {return;}
    let active = true;
    isSetupDone(profile.id).then(done => {
      if (active && !done) {navigationRef.current?.navigate('Setup');}
    });
    return () => {
      active = false;
    };
  }, [profile?.id]);

  useEffect(() => {
    analytics.trackImpressions('BANNER', banners.map(b => b.id));
  }, [banners]);

  // Featured (paid) first, then those with an active promotion.
  const benefitItems = useMemo(
    () =>
      establishments
        .map(establishment => ({
          establishment,
          promotion: (establishment.promotions || []).find(p => p.isActive),
        }))
        .sort(
          (a, b) =>
            Number(b.establishment.isFeatured) - Number(a.establishment.isFeatured) ||
            Number(!!b.promotion) - Number(!!a.promotion),
        )
        .slice(0, MAX_BENEFITS),
    [establishments],
  );

  useEffect(() => {
    analytics.trackImpressions('ESTABLISHMENT', benefitItems.map(i => i.establishment.id));
  }, [benefitItems]);

  // The Comunidad tab is registered as 'events'. "Ver planes para hoy" lands on Planes;
  // the confessions card on Confesiones (with the composer open for "Confesar").
  const openCommunity = (params: EventStackParamList['EventsList']) =>
    navigation.getParent()?.navigate('events' as never, { screen: 'EventsList', params } as never);
  const openPlans = () => openCommunity({ tab: 'planes' });
  // The Negocios tab is registered as 'posts'; it opens on its Beneficios view.
  const openBenefits = () =>
    navigation.getParent()?.navigate('posts' as never, { screen: 'BenefitsList', params: { segment: 'benefits' } } as never);

  const openEstablishment = (establishment: Establishment, promotion?: Promotion) => {
    analytics.trackClick('ESTABLISHMENT', establishment.id);
    if (promotion) {
      navigationRef.current?.navigate(BENEFIT_STACK, {
        screen: BENEFIT_DETAILS,
        params: { data: { promotion, establishment } },
      });
    } else {
      setSelectedEstablishment(establishment);
      setShowEstablishmentModal(true);
    }
  };

  const [hour, setHour] = useState(() => hourOf(new Date()));
  const barStyle = inkAt(hour) === INK_LIGHT ? 'light-content' : 'dark-content';
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler(e => {
    scrollY.value = e.contentOffset.y;
  });

  const firstName = (profile?.name || 'estudiante').split(' ')[0];


  const handleBannerPress = (banner: Banner) => {
    analytics.trackClick('BANNER', banner.id);
    if (banner.linkUrl) {
      Linking.openURL(banner.linkUrl).catch(() => {});
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle={barStyle} />
      {/* Pulling down shows more sky, not a white gap. */}
      <View style={[styles.skyBehind, { backgroundColor: colorAt('skyTop', hour) }]} />

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: globalStyles.getBottomSafeArea(insets) + 8 }}
        showsVerticalScrollIndicator={false}>

        {/* 1. Lo de hoy: razón diaria para abrir la app */}
        <ValleyHero
          topInset={insets.top}
          scrollY={scrollY}
          onHourChange={setHour}
          name={firstName}
          avatarUrl={profile?.avatarUrl}
          onOpenProfile={() => navigation.navigate('Profile')}
          onOpenSchedule={() => {
            productAnalytics.track('my_day_open_schedule');
            navigation.navigate('Schedule');
          }}
          onOpenPlans={openPlans}
        />

        <View style={styles.sheet}>
        {/* 2. Confesiones: lo que más se comenta, a la vista de todos */}
        <ConfessionsHighlight
          onOpen={() => {
            productAnalytics.track('home_confessions', { action: 'open' });
            openCommunity({ tab: 'confesiones' });
          }}
          onCompose={() => {
            productAnalytics.track('home_confessions', { action: 'compose' });
            openCommunity({ tab: 'confesiones', compose: true });
          }}
        />

        {/* 3. Destacados (patrocinados) */}
        {banners.length > 0 && (
          <View style={styles.block}>
            <SectionHeader title="Destacados" />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.hScroll}
              snapToInterval={BANNER_WIDTH + 12}
              decelerationRate="fast">
              {banners.map(banner => (
                <TouchableOpacity
                  key={banner.id}
                  style={styles.bannerCard}
                  activeOpacity={0.9}
                  onPress={() => handleBannerPress(banner)}>
                  {banner.imageUrl ? (
                    <Image source={{ uri: banner.imageUrl }} style={styles.fill} resizeMode="cover" />
                  ) : (
                    <View style={[styles.fill, styles.bannerPlaceholder]}>
                      <MaterialCommunityIcons name="image" size={40} color="rgba(255,255,255,0.5)" />
                    </View>
                  )}
                  {banner.sponsorName ? (
                    <View style={styles.sponsorTag}>
                      <Text style={styles.sponsorTagText} numberOfLines={1}>Patrocinado · {banner.sponsorName}</Text>
                    </View>
                  ) : null}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* 4. Beneficios: un solo carrusel (antes: lista completa + chips) */}
        <View style={styles.block}>
          <SectionHeader title="Beneficios para ti" action="Ver todos" onAction={openBenefits} />
          {benefitItems.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.hScroll}>
              {benefitItems.map(({ establishment, promotion }, i) => (
                <BenefitTicket
                  key={establishment.id}
                  establishment={establishment}
                  promotion={promotion}
                  index={i}
                  background={valley.papel}
                  onPress={() => openEstablishment(establishment, promotion)}
                />
              ))}
            </ScrollView>
          ) : (
            benefitsError ? <LoadError what="los beneficios" onRetry={retryHome} /> :
            <Text style={styles.emptyStateText}>
              {establishmentsLoading ? 'Cargando beneficios…' : 'Aún no hay beneficios disponibles'}
            </Text>
          )}
        </View>
        </View>
      </Animated.ScrollView>

      {selectedEstablishment && (
        <EstablishmentModal
          visible={showEstablishmentModal}
          onClose={() => {
            setShowEstablishmentModal(false);
            setSelectedEstablishment(null);
          }}
          establishment={selectedEstablishment}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: valley.papel },
  skyBehind: { position: 'absolute', top: 0, left: 0, right: 0, height: 420 },
  // One point of overlap hides the seam under the valley.
  sheet: { marginTop: -1, backgroundColor: valley.papel },
  fill: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },

  block: { marginBottom: 28 },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 22, marginBottom: 12,
  },
  sectionTitle: { fontSize: 26, fontWeight: '800', color: valley.tinta, letterSpacing: -0.3 },
  sectionAction: { flexDirection: 'row', alignItems: 'center' },
  sectionActionText: { fontSize: 14, fontWeight: '600', color: colors.primary },
  hScroll: { paddingHorizontal: 22, gap: 12 },

  bannerCard: {
    width: BANNER_WIDTH, height: 270, borderRadius: 6, borderTopRightRadius: 48, overflow: 'hidden', backgroundColor: '#e8ece9',
  },
  bannerPlaceholder: { backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  sponsorTag: {
    position: 'absolute', top: 10, left: 10, right: 10, alignSelf: 'flex-start',
    backgroundColor: 'rgba(0,0,0,0.65)', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3,
  },
  sponsorTagText: { color: colors.white, fontSize: 11, fontWeight: '600' },

  emptyStateText: { paddingHorizontal: 22, fontSize: 15, color: colors.textSecondary },
});
