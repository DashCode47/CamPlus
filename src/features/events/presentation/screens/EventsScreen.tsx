import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  FlatList,
  Alert,
} from 'react-native';

import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors } from '../../../../config/colors';
import { LoadError } from '../../../../components/LoadError';
import { globalStyles, FONT_FAMILY } from '../../../../config/globalStyles';
import { useEventStore } from '../store/event.store';
import { EventCategory, Event } from '../../domain/entities/event.entity';
import { CommunityTab, EventStackParamList } from '../../../../navigation/types';
import { PlansTab } from '../components/PlansTab';
import { PlanDetailSheet } from '../components/PlanDetailSheet';
import { usePlanStore } from '../store/plan.store';
import { parsePlanDate, toDateKey } from '../utils/plan-format';
import { SegmentedControl } from '../../../../components/SegmentedControl';
import { ScreenHeader, HeaderButton } from '../../../../components/ScreenHeader';
import { ConfessionsFeed } from '../../../confessions/presentation/components/ConfessionsFeed';
import { useModerationStore } from '../../../confessions/presentation/store/moderation.store';
import { Text } from '../../../../components/ui/Text';
import { cardSummary } from '../../../../core/utils/a11y';
import { EmptyState } from '../../../../components/ui/EmptyState';

type EventsScreenNavigationProp = NativeStackNavigationProp<EventStackParamList, 'EventsList'>;

const FEATURED_CARD_WIDTH = 260;

interface CalendarDay {
  date: Date;
  dayNumber: number;
  dayName: string;
  isToday: boolean;
  hasEvents: boolean;
  eventCount: number;
}

// Helper function - defined outside component to avoid hoisting issues
const getDayName = (date: Date, isToday: boolean): string => {
  if (isToday) return 'HOY';
  const days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  return days[date.getDay()];
};


export const EventsScreen = () => {
  const navigation = useNavigation<EventsScreenNavigationProp>();
  const insets = useSafeAreaInsets();

  const { events, isLoading: loading, error: eventsError, fetchEvents, attendEvent, cancelAttendance } = useEventStore();
  const { joinPlan, leavePlan, fetchPlans, fetchMyPlans } = usePlanStore();

  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const route = useRoute<RouteProp<EventStackParamList, 'EventsList'>>();
  const [activeTab, setActiveTab] = useState<CommunityTab>(route.params?.tab ?? 'eventos');

  // Links like Home's "Ver planes para hoy" pick the view, also when the tab is already open.
  useEffect(() => {
    if (route.params?.tab) {setActiveTab(route.params.tab);}
  }, [route.params?.tab]);

  // Home's "Confesar": open the composer, then clear the flag so it fires only once.
  const [composeRequest, setComposeRequest] = useState<number | undefined>(undefined);
  useEffect(() => {
    if (!route.params?.compose) {return;}
    setActiveTab('confesiones');
    setComposeRequest(Date.now());
    navigation.setParams({ compose: undefined });
  }, [route.params?.compose, navigation]);

  // Moderators get a button in the header while on Confesiones.
  const { isModerator, pendingCount, checkModerator } = useModerationStore();
  useFocusEffect(
    useCallback(() => {
      checkModerator();
    }, [checkModerator]),
  );
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [planSheetVisible, setPlanSheetVisible] = useState(false);
  const featuredScrollRef = useRef<FlatList>(null);

  // A shared plan link opens its detail sheet. The param is cleared so the
  // same link can be opened again later.
  useEffect(() => {
    const linkedPlanId = route.params?.planId;
    if (!linkedPlanId) {return;}
    setActiveTab('planes');
    setSelectedPlanId(linkedPlanId);
    setPlanSheetVisible(true);
    navigation.setParams({ planId: undefined });
  }, [route.params?.planId, navigation]);

  useEffect(() => {
    fetchEvents();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([fetchEvents(), fetchPlans(), fetchMyPlans()]);
    setRefreshing(false);
  }, [fetchEvents, fetchPlans, fetchMyPlans]);

  // Get featured events (upcoming events with images or most attendees)
  const featuredEvents = useMemo(() => {
    const now = new Date();
    return events
      // Keep an event until it ends, not just until it starts.
      .filter(event => new Date(event.endTime ?? event.startTime) >= now)
      // Destacados (pagados) primero, luego por fecha: es la sección "Próximamente".
      .sort((a, b) =>
        Number(b.isFeatured) - Number(a.isFeatured) ||
        new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
      .slice(0, 5);
  }, [events]);

  // Get calendar days that have events
  const calendarDays = useMemo((): CalendarDay[] => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get unique dates with events
    const eventDatesMap = new Map<string, number>();
    events.forEach(event => {
      const eventDate = new Date(event.startTime);
      eventDate.setHours(0, 0, 0, 0);
      // Only include future events or today's events
      if (eventDate >= today) {
        // Local day: toISOString() is UTC and put evening events on the next day.
        const dateKey = toDateKey(eventDate);
        eventDatesMap.set(dateKey, (eventDatesMap.get(dateKey) || 0) + 1);
      }
    });

    // Convert to sorted array of CalendarDay
    const days: CalendarDay[] = [];
    const sortedDates = Array.from(eventDatesMap.keys()).sort();

    sortedDates.forEach(dateKey => {
      const date = parsePlanDate(dateKey);
      const isToday = date.getTime() === today.getTime();

      days.push({
        date,
        dayNumber: date.getDate(),
        dayName: getDayName(date, isToday),
        isToday,
        hasEvents: true,
        eventCount: eventDatesMap.get(dateKey) || 0,
      });
    });

    // If no events, at least show today
    if (days.length === 0) {
      days.push({
        date: today,
        dayNumber: today.getDate(),
        dayName: 'HOY',
        isToday: true,
        hasEvents: false,
        eventCount: 0,
      });
    }

    return days;
  }, [events]);

  // Get events for selected date
  const eventsForSelectedDate = useMemo(() => {
    const selectedDateStr = toDateKey(selectedDate);
    return events.filter(event => toDateKey(new Date(event.startTime)) === selectedDateStr);
  }, [events, selectedDate]);

  // Auto-select first day with events on load
  useEffect(() => {
    if (calendarDays.length > 0 && !loading) {
      const todayDay = calendarDays.find(d => d.isToday);
      if (todayDay) {
        setSelectedDate(todayDay.date);
      } else {
        setSelectedDate(calendarDays[0].date);
      }
    }
  }, [calendarDays, loading]);

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  };

  const formatTimeRange = (startDate: string, endDate: string | null) => {
    const start = formatTime(startDate);
    if (endDate) {
      const end = formatTime(endDate);
      return `${start} - ${end} hrs`;
    }
    return `${start} hrs`;
  };

  const formatShortDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
    });
  };

  const getCategoryLabel = (category: EventCategory): string => {
    const labels: Record<EventCategory, string> = {
      [EventCategory.ALL]: 'Todos',
      [EventCategory.ACADEMIC]: 'Académico',
      [EventCategory.SPORTS]: 'Deportes',
      [EventCategory.SOCIAL]: 'Social',
      [EventCategory.PRIVATE]: 'Privado',
      [EventCategory.OTHER]: 'Otro',
    };
    return labels[category] || 'Evento';
  };

  const getCategoryType = (category: EventCategory): string => {
    const types: Record<EventCategory, string> = {
      [EventCategory.ALL]: 'Evento',
      [EventCategory.ACADEMIC]: 'Charla',
      [EventCategory.SPORTS]: 'Deportes',
      [EventCategory.SOCIAL]: 'Social',
      [EventCategory.PRIVATE]: 'Privado',
      [EventCategory.OTHER]: 'Taller',
    };
    return types[category] || 'Evento';
  };

  const handleEventPress = (eventId: string) => {
    navigation.navigate('EventDetail', { eventId });
  };

  const handleAttendEvent = async (eventId: string, isAttending: boolean) => {
    const failed = () => Alert.alert('No se guardó el cambio', 'Revisa tu conexión e intenta de nuevo.');
    if (!isAttending) {
      if (!(await attendEvent(eventId))) {failed();}
      return;
    }
    Alert.alert('¿Cancelar tu asistencia?', 'Puedes volver a apuntarte cuando quieras.', [
      { text: 'Seguir asistiendo', style: 'cancel' },
      {
        text: 'Cancelar asistencia',
        style: 'destructive',
        onPress: async () => { if (!(await cancelAttendance(eventId))) {failed();} },
      },
    ]);
  };

  const handleCreateEvent = () => {
    navigation.navigate('CreateEvent');
  };

  const handlePlanPress = (planId: string) => {
    setSelectedPlanId(planId);
    setPlanSheetVisible(true);
  };

  const handleClosePlanSheet = () => {
    setPlanSheetVisible(false);
    setTimeout(() => {
      setSelectedPlanId(null);
    }, 300);
  };

  const handleJoinPlan = async (leave: boolean) => {
    if (!selectedPlanId) { return; }
    if (leave) {
      await leavePlan(selectedPlanId);
    } else {
      await joinPlan(selectedPlanId);
    }
  };

  const renderFeaturedCard = ({ item, index }: { item: Event; index: number }) => {
    const isEven = index % 2 === 0;
    return (
      <TouchableOpacity
        style={styles.featuredCard}
        onPress={() => handleEventPress(item.id)}
        activeOpacity={0.9}>
        <View style={[
          styles.featuredCardInner,
          isEven ? styles.featuredCardRoundedLeft : styles.featuredCardRoundedRight,
        ]}>
          {item.imageUrl ? (
            <Image
              source={{ uri: item.imageUrl }}
              style={styles.featuredImage}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.featuredImagePlaceholder, { backgroundColor: colors.primary }]}>
              <MaterialCommunityIcons name="calendar-star" size={64} color="rgba(255,255,255,0.3)" />
            </View>
          )}
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.8)']}
            style={styles.featuredGradient}
          />
          {/* Badge */}
          {!item.isAccepted ? (
            <View style={[styles.featuredBadge, styles.pendingBadge]}>
              <Text style={[styles.featuredBadgeText, styles.pendingBadgeText]}>EN REVISIÓN</Text>
            </View>
          ) : item.isFeatured && (
            <View style={styles.featuredBadge}>
              <Text style={styles.featuredBadgeText}>DESTACADO</Text>
            </View>
          )}
          {/* Content */}
          <View style={styles.featuredContent}>
            <Text style={styles.featuredCategory}>
              {getCategoryLabel(item.category).toUpperCase()}
            </Text>
            <Text style={styles.featuredTitle} numberOfLines={2}>
              {item.title}
            </Text>
            <View style={styles.featuredDateRow}>
              <MaterialCommunityIcons name="calendar-month" size={16} color="rgba(255,255,255,0.9)" />
              <Text style={styles.featuredDateText}>{formatShortDate(item.startTime)}</Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // The strip lists only days with events, which can be weeks or months apart,
  // so each chip says its month (and the year when it isn't this one).
  const monthLabel = (date: Date): string => {
    const month = date.toLocaleDateString('es-ES', { month: 'short' }).replace('.', '').toUpperCase();
    return date.getFullYear() === new Date().getFullYear() ? month : `${month} ${date.getFullYear()}`;
  };

  const renderCalendarDay = (day: CalendarDay) => {
    const isSelected = toDateKey(day.date) === toDateKey(selectedDate);

    return (
      <TouchableOpacity
        key={toDateKey(day.date)}
        style={[
          styles.calendarDay,
          day.isToday && isSelected && styles.calendarDayToday,
          isSelected && !day.isToday && styles.calendarDaySelected,
        ]}
        onPress={() => setSelectedDate(day.date)}
        activeOpacity={0.7}>
        <Text style={[
          styles.calendarDayName,
          (isSelected || day.isToday) && isSelected && styles.calendarDayNameActive,
        ]}>
          {day.dayName}
        </Text>
        <Text style={[
          styles.calendarDayNumber,
          (isSelected || day.isToday) && isSelected && styles.calendarDayNumberActive,
        ]}>
          {day.dayNumber}
        </Text>
        <Text style={[
          styles.calendarDayMonth,
          isSelected && styles.calendarDayNameActive,
        ]}>
          {monthLabel(day.date)}
        </Text>
        {day.hasEvents && isSelected && (
          <View style={styles.calendarDayDot} />
        )}
      </TouchableOpacity>
    );
  };

  const renderEventCard = (event: Event) => {
    return (
      <TouchableOpacity
        key={event.id}
        style={styles.eventCard}
        onPress={() => handleEventPress(event.id)}
        accessible={false}
        activeOpacity={0.8}>
        <View
          style={styles.eventCardContent}
          {...cardSummary(`${event.title}, ${formatTimeRange(event.startTime, event.endTime)}, ${event.location}`, () => handleEventPress(event.id))}>
          {/* Image */}
          <View style={styles.eventImageContainer}>
            {event.imageUrl ? (
              <Image
                source={{ uri: event.imageUrl }}
                style={styles.eventImage}
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.eventImagePlaceholder, { backgroundColor: colors.primary }]}>
                <MaterialCommunityIcons name="calendar" size={32} color="rgba(255,255,255,0.5)" />
              </View>
            )}
          </View>

          {/* Details */}
          <View style={styles.eventDetails}>
            <View style={styles.eventHeaderRow}>
              <Text style={styles.eventTitle} numberOfLines={2}>
                {event.title}
              </Text>
              <View style={styles.eventTypeBadge}>
                <Text style={styles.eventTypeBadgeText}>
                  {getCategoryType(event.category)}
                </Text>
              </View>
            </View>

            {!event.isAccepted && (
              <View style={styles.pendingPill}>
                <MaterialCommunityIcons name="clock-outline" size={13} color="#B45309" />
                <Text style={styles.pendingPillText}>En revisión · solo tú lo ves</Text>
              </View>
            )}

            <View style={styles.eventInfoContainer}>
              <View style={styles.eventInfoRow}>
                <MaterialCommunityIcons name="clock-outline" size={18} color={colors.accent} />
                <Text style={styles.eventInfoText}>
                  {formatTimeRange(event.startTime, event.endTime)}
                </Text>
              </View>
              <View style={styles.eventInfoRow}>
                <MaterialCommunityIcons name="map-marker-outline" size={18} color={colors.accent} />
                <Text style={styles.eventInfoText} numberOfLines={1}>
                  {event.location}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Action Button */}
        <TouchableOpacity
          style={[
            styles.attendButton,
            event.isAttending && styles.attendButtonActive,
          ]}
          onPress={() => handleAttendEvent(event.id, event.isAttending)}
          accessibilityRole="button"
          accessibilityState={{ selected: event.isAttending }}
          accessibilityLabel={`${event.isAttending ? 'Cancelar asistencia' : 'Asistir'}: ${event.title}`}
          activeOpacity={0.8}>
          <Text style={[
            styles.attendButtonText,
            event.isAttending && styles.attendButtonTextActive,
          ]}>
            {event.isAttending ? 'Asistirás' : 'Asistir'}
          </Text>
          <MaterialCommunityIcons
            name={event.isAttending ? 'check-circle' : 'check-circle-outline'}
            size={18}
            color={event.isAttending ? colors.primary : colors.primaryDark}
          />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F6F8F7" />

      <ScreenHeader
        title="Comunidad"
        right={
          activeTab === 'confesiones' && isModerator ? (
            <HeaderButton
              icon="shield-account-outline"
              accessibilityLabel="Moderación"
              badge={pendingCount}
              onPress={() => navigation.navigate('Moderation')}
            />
          ) : activeTab === 'eventos' ? (
            <HeaderButton icon="plus" accessibilityLabel="Crear evento" onPress={handleCreateEvent} />
          ) : activeTab === 'planes' ? (
            <HeaderButton
              icon="calendar-account"
              accessibilityLabel="Mis planes"
              onPress={() => navigation.navigate('MyPlans')}
            />
          ) : null
        }
      />

      <SegmentedControl
        style={styles.segments}
        value={activeTab}
        onChange={setActiveTab}
        segments={[
          { key: 'eventos', label: 'Eventos', icon: 'calendar-star' },
          { key: 'planes', label: 'Planes', icon: 'account-group-outline' },
          { key: 'confesiones', label: 'Confesiones', icon: 'incognito' },
        ]}
      />

      {/* Confesiones has its own list (paged), so it doesn't go inside the ScrollView */}
      {activeTab === 'confesiones' ? (
        <ConfessionsFeed composeRequest={composeRequest} />
      ) : (
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: globalStyles.getBottomSafeArea(insets) + 80 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>

        {/* Content for Eventos Tab */}
        {activeTab === 'eventos' && (
          <>
            {/* Featured Section */}
            {featuredEvents.length > 0 && (
              <View style={styles.featuredSection}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Próximamente</Text>
                  {/* <TouchableOpacity>
                <Text style={styles.seeAllText}>Ver todo</Text>
              </TouchableOpacity> */}
                </View>

                <FlatList
                  ref={featuredScrollRef}
                  data={featuredEvents}
                  renderItem={renderFeaturedCard}
                  keyExtractor={(item) => item.id}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.featuredList}
                  snapToInterval={FEATURED_CARD_WIDTH + 16}
                  decelerationRate="fast"
                />
              </View>
            )}

            {/* Weekly Calendar Strip */}
            {calendarDays.length > 0 && (
              <View style={styles.calendarSection}>
                <Text style={styles.calendarTitle}>Fechas con eventos</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.calendarContainer}>
                  {calendarDays.map(renderCalendarDay)}
                </ScrollView>
              </View>
            )}

            {/* Events Feed */}
            <View style={styles.eventsSection}>
              {loading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color={colors.primary} />
                  <Text style={styles.loadingText}>Cargando eventos...</Text>
                </View>
              ) : eventsError && events.length === 0 ? (
                <LoadError what="los eventos" onRetry={() => fetchEvents()} />
              ) : eventsForSelectedDate.length === 0 ? (
                <EmptyState
                  icon="calendar-blank"
                  title="No hay eventos"
                  text="No hay eventos programados para esta fecha"
                  action={{ label: 'Crear evento', icon: 'plus', onPress: handleCreateEvent }}
                />
              ) : (
                <View style={styles.eventsList}>
                  {eventsForSelectedDate.map(renderEventCard)}
                </View>
              )}
            </View>
          </>
        )}

        {/* Content for Planes Tab */}
        {activeTab === 'planes' && (
          <PlansTab
            onPlanPress={handlePlanPress}
            onMyPlansPress={() => navigation.navigate('MyPlans')}
          />
        )}
      </ScrollView>
      )}


      {/* Plan Detail Sheet */}
      <PlanDetailSheet
        planId={selectedPlanId}
        visible={planSheetVisible}
        onClose={handleClosePlanSheet}
        onJoin={handleJoinPlan}
        onViewComments={(id, title) => {
          navigation.navigate('PlanComments', { planId: id, planTitle: title });
        }}
        onManage={(id) => {
          handleClosePlanSheet();
          navigation.navigate('ManagePlanParticipants', { planId: id });
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F8F7',
  },

  // Header

  // Scroll
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
  },

  // Featured Section
  featuredSection: {
    paddingTop: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  sectionTitle: {
    fontSize: 24,
    fontFamily: FONT_FAMILY.BOLD,
    color: colors.primaryDark,
    letterSpacing: -0.5,
  },
  seeAllText: {
    fontSize: 14,
    fontFamily: FONT_FAMILY.BOLD,
    color: colors.primary,
  },
  featuredList: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 16,
  },
  featuredCard: {
    width: FEATURED_CARD_WIDTH,
    marginRight: 16,
  },
  featuredCardInner: {
    shadowOffset: { width: 0, height: 8 },
    width: '100%',
    aspectRatio: 4 / 5,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  featuredCardRoundedLeft: {
    borderTopLeftRadius: 32,
    borderBottomRightRadius: 32,
    borderTopRightRadius: 12,
    borderBottomLeftRadius: 12,
  },
  featuredCardRoundedRight: {
    borderTopRightRadius: 32,
    borderBottomLeftRadius: 32,
    borderTopLeftRadius: 12,
    borderBottomRightRadius: 12,
  },
  featuredImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  featuredImagePlaceholder: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  featuredGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  featuredBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: colors.accent,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
  },
  pendingBadge: {
    backgroundColor: '#FEF3C7',
  },
  pendingBadgeText: {
    color: '#B45309',
  },
  pendingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    marginTop: 6,
  },
  pendingPillText: {
    fontSize: 12,
    fontFamily: FONT_FAMILY.BOLD,
    color: '#B45309',
  },
  featuredBadgeText: {
    fontSize: 10,
    fontFamily: FONT_FAMILY.BOLD,
    color: colors.primary,
    letterSpacing: 1,
  },
  featuredContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
  },
  featuredCategory: {
    fontSize: 12,
    fontFamily: FONT_FAMILY.BOLD,
    color: colors.accent,
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  featuredTitle: {
    fontSize: 24,
    fontFamily: FONT_FAMILY.BOLD,
    color: colors.white,
    lineHeight: 28,
    marginBottom: 8,
  },
  featuredDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  featuredDateText: {
    fontSize: 14,
    fontFamily: FONT_FAMILY.MEDIUM,
    color: 'rgba(255,255,255,0.9)',
  },

  // Calendar Section
  calendarSection: {
    paddingTop: 16,
  },
  calendarTitle: {
    fontSize: 20,
    fontFamily: FONT_FAMILY.BOLD,
    color: colors.primaryDark,
    paddingHorizontal: 20,
    marginBottom: 16,
    letterSpacing: -0.3,
  },
  calendarContainer: {
    paddingHorizontal: 20,
    gap: 12,
    paddingBottom: 8,
  },
  calendarDay: {
    minWidth: 64,
    minHeight: 84,
    paddingVertical: 8,
    paddingHorizontal: 8,
    backgroundColor: colors.white,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginRight: 12,
  },
  calendarDaySelected: {
    shadowOffset: { width: 0, height: 4 },
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    shadowColor: colors.primary,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  calendarDayToday: {
    shadowOffset: { width: 0, height: 8 },
    minWidth: 68,
    minHeight: 96,
    backgroundColor: colors.primary,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    borderColor: colors.primary,
    transform: [{ translateY: -4 }],
    shadowColor: colors.primary,
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  calendarDayName: {
    fontSize: 10,
    fontFamily: FONT_FAMILY.SEMI_BOLD,
    color: colors.textMuted,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  calendarDayNameActive: {
    color: 'rgba(255,255,255,0.8)',
  },
  calendarDayNumber: {
    fontSize: 20,
    fontFamily: FONT_FAMILY.BOLD,
    color: colors.primaryDark,
  },
  calendarDayMonth: {
    fontSize: 10,
    fontFamily: FONT_FAMILY.SEMI_BOLD,
    color: colors.textMuted,
    marginTop: 2,
  },
  calendarDayNumberActive: {
    color: colors.white,
    fontSize: 28,
  },
  calendarDayDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accent,
    marginTop: 4,
  },

  // Events Section
  eventsSection: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  eventsList: {
    gap: 20,
  },

  // Event Card
  eventCard: {
    shadowOffset: { width: 0, height: 2 },
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 12,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    gap: 12,
  },
  eventCardContent: {
    flexDirection: 'row',
    gap: 16,
  },
  eventImageContainer: {
    width: 96,
    height: 112,
    borderRadius: 12,
    overflow: 'hidden',
  },
  eventImage: {
    width: '100%',
    height: '100%',
  },
  eventImagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  eventDetails: {
    flex: 1,
    paddingVertical: 4,
  },
  eventHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  eventTitle: {
    fontSize: 18,
    fontFamily: FONT_FAMILY.BOLD,
    color: colors.primaryDark,
    flex: 1,
    lineHeight: 22,
    marginRight: 8,
  },
  eventTypeBadge: {
    backgroundColor: `${colors.primary}1A`,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  eventTypeBadgeText: {
    fontSize: 10,
    fontFamily: FONT_FAMILY.BOLD,
    color: colors.primary,
  },
  eventInfoContainer: {
    marginTop: 'auto',
    gap: 6,
  },
  eventInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  eventInfoText: {
    fontSize: 14,
    fontFamily: FONT_FAMILY.MEDIUM,
    color: '#6B7280',
    flex: 1,
  },

  // Attend Button
  attendButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingVertical: 12,
    gap: 8,
  },
  attendButtonActive: {
    backgroundColor: `${colors.primary}1A`,
  },
  attendButtonText: {
    fontSize: 14,
    fontFamily: FONT_FAMILY.BOLD,
    color: colors.primaryDark,
  },
  attendButtonTextActive: {
    color: colors.primary,
  },

  // Loading & Empty states
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    fontFamily: FONT_FAMILY.MEDIUM,
    color: colors.textMuted,
  },

  // FAB

  // Tabs
  segments: {
    marginHorizontal: 20,
    marginTop: 4,
    marginBottom: 16,
  },
});
