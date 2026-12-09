import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
  FlatList,
} from 'react-native';

import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors } from '../../../../config/colors';
import { globalStyles, FONT_FAMILY } from '../../../../config/globalStyles';
import { useEventStore } from '../store/event.store';
import { EventCategory, Event } from '../../domain/entities/event.entity';
import { EventStackParamList } from '../../../../navigation/types';
import { PlansTab } from '../components/PlansTab';
import { PlanDetailSheet } from '../components/PlanDetailSheet';
import { usePlanStore } from '../store/plan.store';
import { ScreenHeader } from '../../../../components/ScreenHeader';

type EventsScreenNavigationProp = NativeStackNavigationProp<EventStackParamList, 'EventsList'>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');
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

type TabType = 'eventos' | 'planes';

export const EventsScreen = () => {
  const navigation = useNavigation<EventsScreenNavigationProp>();
  const insets = useSafeAreaInsets();

  const { events, isLoading: loading, fetchEvents, attendEvent, cancelAttendance } = useEventStore();
  const { joinPlan, leavePlan, plans } = usePlanStore();

  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [activeTab, setActiveTab] = useState<TabType>('eventos');
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [planSheetVisible, setPlanSheetVisible] = useState(false);
  const featuredScrollRef = useRef<FlatList>(null);

  useEffect(() => {
    fetchEvents();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchEvents();
    setRefreshing(false);
  }, [fetchEvents]);

  // Get featured events (upcoming events with images or most attendees)
  const featuredEvents = useMemo(() => {
    const now = new Date();
    return events
      .filter(event => new Date(event.startTime) >= now)
      // Destacados (pagados) primero, luego por asistentes
      .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.attendeesCount - a.attendeesCount)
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
        const dateKey = eventDate.toISOString().split('T')[0];
        eventDatesMap.set(dateKey, (eventDatesMap.get(dateKey) || 0) + 1);
      }
    });

    // Convert to sorted array of CalendarDay
    const days: CalendarDay[] = [];
    const sortedDates = Array.from(eventDatesMap.keys()).sort();

    sortedDates.forEach(dateKey => {
      const date = new Date(dateKey);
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
    const selectedDateStr = selectedDate.toISOString().split('T')[0];
    return events.filter(event => {
      const eventDate = new Date(event.startTime);
      const eventDateStr = eventDate.toISOString().split('T')[0];
      return eventDateStr === selectedDateStr;
    });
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
    if (isAttending) {
      await cancelAttendance(eventId);
    } else {
      await attendEvent(eventId);
    }
  };

  const handleCreateEvent = () => {
    navigation.navigate('CreateEvent');
  };

  const handlePlanPress = (planId: string) => {
    setSelectedPlanId(planId);
    setPlanSheetVisible(true);
  };

  const handleCreatePlan = () => {
    navigation.navigate('CreatePlan');
  };

  const handleClosePlanSheet = () => {
    setPlanSheetVisible(false);
    setTimeout(() => {
      setSelectedPlanId(null);
    }, 300);
  };

  const handleJoinPlan = async () => {
    if (!selectedPlanId) return;
    const plan = plans.find(p => p.id === selectedPlanId);
    if (plan?.isParticipating) {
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
          {item.isFeatured && (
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

  const renderCalendarDay = (day: CalendarDay) => {
    const isSelected = day.date.toISOString().split('T')[0] === selectedDate.toISOString().split('T')[0];

    return (
      <TouchableOpacity
        key={day.date.toISOString()}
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
        activeOpacity={0.8}>
        <View style={styles.eventCardContent}>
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
          activeOpacity={0.8}>
          <Text style={[
            styles.attendButtonText,
            event.isAttending && styles.attendButtonTextActive,
          ]}>
            {event.isAttending ? 'Asistiendo' : 'Asistir'}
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

      <ScreenHeader title="Eventos y Planes" />

      {/* Tabs */}
      <View style={styles.tabsContainer}>
        <View style={styles.tabsWrapper}>
          <TouchableOpacity
            style={[
              styles.tab,
              activeTab === 'eventos' && styles.tabActive,
            ]}
            onPress={() => setActiveTab('eventos')}
            activeOpacity={0.7}>
            <Text style={[
              styles.tabText,
              activeTab === 'eventos' && styles.tabTextActive,
            ]}>
              Eventos
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.tab,
              activeTab === 'planes' && styles.tabActive,
            ]}
            onPress={() => setActiveTab('planes')}
            activeOpacity={0.7}>
            <Text style={[
              styles.tabText,
              activeTab === 'planes' && styles.tabTextActive,
            ]}>
              Planes
            </Text>
          </TouchableOpacity>
        </View>
      </View>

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
                <Text style={styles.calendarTitle}>Calendario Semanal</Text>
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
              ) : eventsForSelectedDate.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <MaterialCommunityIcons name="calendar-blank" size={64} color="#D1D5DB" />
                  <Text style={styles.emptyTitle}>No hay eventos</Text>
                  <Text style={styles.emptySubtitle}>
                    No hay eventos programados para esta fecha
                  </Text>
                  <TouchableOpacity
                    style={styles.createEventButton}
                    onPress={handleCreateEvent}
                    activeOpacity={0.8}>
                    <MaterialCommunityIcons name="plus" size={20} color={colors.white} />
                    <Text style={styles.createEventButtonText}>Crear Evento</Text>
                  </TouchableOpacity>
                </View>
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
            onCreatePress={handleCreatePlan}
            onMyPlansPress={() => navigation.navigate('MyPlans')}
          />
        )}
      </ScrollView>

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={activeTab === 'eventos' ? handleCreateEvent : handleCreatePlan}
        activeOpacity={0.9}>
        <MaterialCommunityIcons name="plus" size={28} color={colors.white} />
      </TouchableOpacity>

      {/* Plan Detail Sheet */}
      <PlanDetailSheet
        planId={selectedPlanId}
        visible={planSheetVisible}
        onClose={handleClosePlanSheet}
        onJoin={handleJoinPlan}
        onViewComments={(id, title) => {
          navigation.navigate('PlanComments', { planId: id, planTitle: title });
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
    minWidth: 60,
    height: 72,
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
    minWidth: 64,
    height: 84,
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
    color: '#9CA3AF',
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
    color: '#9CA3AF',
  },
  emptyContainer: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: FONT_FAMILY.BOLD,
    color: colors.primaryDark,
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: FONT_FAMILY.REGULAR,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 32,
  },
  createEventButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
    marginTop: 24,
  },
  createEventButtonText: {
    fontSize: 16,
    fontFamily: FONT_FAMILY.BOLD,
    color: colors.white,
  },

  // FAB
  fab: {
    shadowOffset: { width: 0, height: 8 },
    position: 'absolute',
    bottom: globalStyles.bottomNavigatorHeight + 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },

  // Tabs
  tabsContainer: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: 'rgba(246, 248, 247, 0.95)',
  },
  tabsWrapper: {
    shadowOffset: { width: 0, height: 2 },
    backgroundColor: colors.white,
    padding: 4,
    borderRadius: 100,
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  tabActive: {
    shadowOffset: { width: 0, height: 4 },
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  tabText: {
    fontSize: 14,
    fontFamily: FONT_FAMILY.BOLD,
    color: '#6B7280',
  },
  tabTextActive: {
    color: colors.white,
  },
});
