import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Image,
  Linking,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../../../../navigation/types';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../../../config/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { globalStyles } from '../../../../config/globalStyles';
import { navigationRef } from '../../../../navigation/RootNavigator';
import { BENEFIT_DETAILS, BENEFIT_STACK } from '../../../../config/constants';
import useHome from '../hooks/useHome';
import EstablishmentModal from '../../../establishments/presentation/components/EstablishmentModal';
import { HomeSkeletonLoader } from '../components/HomeSkeletonLoader';
import { Establishment, Promotion } from '../../../establishments/domain/entities/establishment.entity';
import { Banner } from '../../../marketing/domain/entities/banner.entity';
import { analytics } from '../../../../services/analytics.service';
import { productAnalytics } from '../../../../services/product-analytics';
import { useDigestScheduler } from '../../../notifications/presentation/hooks/useDigestScheduler';
import { MyDayCard } from '../../../schedule/presentation/components/MyDayCard';
import { useScheduleStore } from '../../../schedule/presentation/store/schedule.store';
import { todayHeadline } from '../../../schedule/utils/schedule.utils';
import { isSetupDone } from '../../../onboarding/utils/setup-storage';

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
    bannersLoading,
  } = useHome();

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

  const openTab = (tab: string) => () => navigation.getParent()?.navigate(tab as never);
  // "Ver planes para hoy" lands on the Planes view of the Eventos tab.
  const openPlans = () =>
    navigation.getParent()?.navigate('events' as never, { screen: 'EventsList', params: { tab: 'planes' } } as never);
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

  const firstName = (profile?.name || 'estudiante').split(' ')[0];
  const scheduleClasses = useScheduleStore(state => state.classes);
  const headline = todayHeadline(scheduleClasses);

  const shortcuts: Array<{ label: string; icon: string; color: string; tint: string; onPress: () => void }> = [
    { label: 'Horario', icon: 'calendar-clock', color: colors.primary, tint: `${colors.primary}14`, onPress: () => navigation.navigate('Schedule') },
    { label: 'Empleos', icon: 'briefcase-outline', color: '#2F6FDE', tint: '#2F6FDE14', onPress: () => navigation.navigate('Jobs') },
    { label: 'Beneficios', icon: 'ticket-percent-outline', color: '#D98E04', tint: `${colors.accent}26`, onPress: openBenefits },
    { label: 'Eventos', icon: 'party-popper', color: '#8E44AD', tint: '#8E44AD14', onPress: openTab('events') },
    { label: 'Confesiones', icon: 'incognito', color: '#C0392B', tint: '#C0392B14', onPress: () => navigation.navigate('Confessions') },
  ];

  const handleBannerPress = (banner: Banner) => {
    analytics.trackClick('BANNER', banner.id);
    if (banner.linkUrl) {
      Linking.openURL(banner.linkUrl).catch(() => {});
    }
  };

  if (establishmentsLoading || bannersLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#f6f8f7" />
        <HomeSkeletonLoader />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f6f8f7" />

      <View style={styles.bgBlobContainer} pointerEvents="none">
        <View style={styles.bgBlobPrimary} />
        <View style={styles.bgBlobAccent} />
      </View>

      <View style={styles.topNavBar}>
        <TouchableOpacity
          style={styles.profileButton}
          onPress={() => navigation.navigate('Profile')}>
          {profile?.avatarUrl ? (
            <Image source={{ uri: profile.avatarUrl }} style={styles.profileAvatar} />
          ) : (
            <View style={styles.profileAvatarPlaceholder}>
              <MaterialCommunityIcons name="account" size={24} color={colors.primary} />
            </View>
          )}
        </TouchableOpacity>

        <View style={styles.greeting}>
          <Text style={styles.greetingTitle} numberOfLines={1}>
            Hola, {firstName}
          </Text>
          <Text style={[styles.greetingSubtitle, headline && styles.greetingHeadline]} numberOfLines={1}>
            {headline || profile?.career || 'Estudiante'}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.notificationButton}
          onPress={() => navigation.navigate('NotificationSettings')}
          accessibilityLabel="Notificaciones">
          <MaterialCommunityIcons name="bell-outline" size={22} color={colors.primaryDark} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{
          paddingTop: 8,
          paddingBottom: globalStyles.getBottomSafeArea(insets) + 20,
        }}
        showsVerticalScrollIndicator={false}>

        {/* 1. Lo de hoy: razón diaria para abrir la app */}
        <MyDayCard
          onOpenSchedule={() => {
            productAnalytics.track('my_day_open_schedule');
            navigation.navigate('Schedule');
          }}
          onOpenEvents={openPlans}
        />

        {/* 2. Accesos rápidos */}
        <View style={styles.shortcuts}>
          {shortcuts.map(item => (
            <TouchableOpacity
              key={item.label}
              style={styles.shortcut}
              activeOpacity={0.8}
              onPress={() => {
                productAnalytics.track('home_shortcut', { shortcut: item.label.toLowerCase() });
                item.onPress();
              }}>
              <View style={[styles.shortcutIcon, { backgroundColor: item.tint }]}>
                <MaterialCommunityIcons name={item.icon} size={24} color={item.color} />
              </View>
              <Text style={styles.shortcutLabel} numberOfLines={1}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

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
              {benefitItems.map(({ establishment, promotion }) => (
                <TouchableOpacity
                  key={establishment.id}
                  style={[styles.benefitCard, establishment.isFeatured && styles.benefitCardFeatured]}
                  activeOpacity={0.85}
                  onPress={() => openEstablishment(establishment, promotion)}>
                  <View style={styles.benefitImageWrap}>
                    {promotion?.imageUrl || establishment.imageUrl ? (
                      <Image
                        source={{ uri: promotion?.imageUrl || establishment.imageUrl }}
                        style={styles.fill}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={[styles.fill, styles.benefitPlaceholder]}>
                        <MaterialCommunityIcons name="store" size={28} color={colors.primary} />
                      </View>
                    )}
                    {promotion?.discount ? (
                      <View style={styles.discountTag}>
                        <Text style={styles.discountText}>-{promotion.discount}%</Text>
                      </View>
                    ) : null}
                    {establishment.isFeatured ? (
                      <View style={styles.featuredTag}>
                        <Text style={styles.featuredText}>★ Destacado</Text>
                      </View>
                    ) : null}
                  </View>
                  <View style={styles.benefitBody}>
                    <Text style={styles.benefitName} numberOfLines={1}>{establishment.name}</Text>
                    <Text style={styles.benefitPromo} numberOfLines={2}>
                      {promotion?.title || establishment.description || establishment.address || 'Ver establecimiento'}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="store-off" size={40} color="#ccc" />
              <Text style={styles.emptyStateText}>Aún no hay beneficios disponibles</Text>
            </View>
          )}
        </View>
      </ScrollView>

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
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f6f8f7', paddingTop: 20 },
  fill: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  bgBlobContainer: { position: 'absolute', top: 0, left: 0, right: 0, height: 420, overflow: 'hidden', zIndex: 0 },
  bgBlobPrimary: {
    position: 'absolute', top: -100, left: -100, width: 300, height: 300, borderRadius: 150,
    backgroundColor: `${colors.primary}12`,
  },
  bgBlobAccent: {
    position: 'absolute', top: -40, right: -100, width: 260, height: 260, borderRadius: 130,
    backgroundColor: `${colors.accent}26`,
  },

  topNavBar: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 20, paddingVertical: 12,
  },
  profileButton: { width: 44, height: 44 },
  profileAvatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: colors.white },
  profileAvatarPlaceholder: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.white,
    justifyContent: 'center', alignItems: 'center',
  },
  greeting: { flex: 1 },
  greetingTitle: { fontSize: 22, fontWeight: '800', color: colors.primaryDark },
  greetingSubtitle: { fontSize: 13, color: '#6B6F6C', marginTop: 1 },
  greetingHeadline: { color: colors.primary, fontWeight: '600' },
  notificationButton: {
    width: 44, height: 44, borderRadius: 14, backgroundColor: colors.white,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: colors.primaryDark, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 1,
  },
  scrollView: { flex: 1 },

  shortcuts: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 28 },
  shortcut: { alignItems: 'center', width: 70 },
  shortcutIcon: { width: 56, height: 56, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginBottom: 6 },
  shortcutLabel: { fontSize: 11, fontWeight: '600', color: colors.primaryDark },

  block: { marginBottom: 28 },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, marginBottom: 12,
  },
  sectionTitle: { fontSize: 19, fontWeight: '800', color: colors.primaryDark },
  sectionAction: { flexDirection: 'row', alignItems: 'center' },
  sectionActionText: { fontSize: 14, fontWeight: '600', color: colors.primary },
  hScroll: { paddingHorizontal: 20, gap: 12 },

  bannerCard: {
    width: BANNER_WIDTH, height: 270, borderRadius: 20, overflow: 'hidden', backgroundColor: '#e8ece9',
  },
  bannerPlaceholder: { backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  sponsorTag: {
    position: 'absolute', top: 10, left: 10, right: 10, alignSelf: 'flex-start',
    backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3,
  },
  sponsorTagText: { color: colors.white, fontSize: 10, fontWeight: '600' },

  benefitCard: {
    width: 168, backgroundColor: colors.white, borderRadius: 18, overflow: 'hidden',
    borderWidth: 1, borderColor: '#EDF0EE',
  },
  benefitCardFeatured: { borderColor: colors.accent, borderWidth: 2 },
  benefitImageWrap: { height: 104, backgroundColor: '#F1F4F2' },
  benefitPlaceholder: { justifyContent: 'center', alignItems: 'center' },
  discountTag: {
    position: 'absolute', bottom: 8, left: 8, backgroundColor: colors.primary,
    borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2,
  },
  discountText: { color: colors.white, fontSize: 12, fontWeight: '800' },
  featuredTag: {
    position: 'absolute', top: 8, left: 8, backgroundColor: colors.accent,
    borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2,
  },
  featuredText: { color: colors.primaryDark, fontSize: 10, fontWeight: '800' },
  benefitBody: { padding: 12, gap: 2 },
  benefitName: { fontSize: 14, fontWeight: '700', color: colors.primaryDark },
  benefitPromo: { fontSize: 12, color: '#6B6F6C', lineHeight: 16 },

  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 32 },
  emptyStateText: { marginTop: 12, fontSize: 14, color: '#999' },
});
