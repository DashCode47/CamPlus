import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';

import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, valley } from '../../../../config/colors';
import { LoadError } from '../../../../components/LoadError';
import { globalStyles } from '../../../../config/globalStyles';
import { useEventStore } from '../store/event.store';
import { EventCategory, Event } from '../../domain/entities/event.entity';
import { allDayLabel } from '../utils/all-day';
import { CommunityTab, EventStackParamList } from '../../../../navigation/types';
import { PosterArt } from '../posters/EventPoster';
import { PosterStack } from '../posters/PosterStack';
import { thud } from '../../../../core/utils/haptics';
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
import { showDialog } from '../../../../components/Dialog';

type EventsScreenNavigationProp = NativeStackNavigationProp<EventStackParamList, 'EventsList'>;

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
  if (isToday) {return 'Hoy';}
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
        dayName: 'Hoy',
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

  const formatTimeRange = ({ startTime, endTime, isAllDay }: Event) => {
    if (isAllDay) {return allDayLabel(startTime, endTime);}
    const start = formatTime(startTime);
    if (endTime) {
      const end = formatTime(endTime);
      return `${start} a ${end}`;
    }
    return start;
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
    const failed = () => showDialog('No se guardó el cambio', 'Revisa tu conexión e intenta de nuevo.');
    if (!isAttending) {
      if (!(await attendEvent(eventId))) {failed();}
      return;
    }
    showDialog('¿Cancelar tu asistencia?', 'Puedes volver a apuntarte cuando quieras.', [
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

  const handleClosePlanSheet = () => setPlanSheetVisible(false);

  const handleJoinPlan = async (leave: boolean) => {
    if (!selectedPlanId) { return false; }
    return leave ? leavePlan(selectedPlanId) : joinPlan(selectedPlanId);
  };

  const posterDetails = (event: Event) =>
    [getCategoryType(event.category), event.isAllDay ? null : formatTime(event.startTime), event.location].filter(Boolean).join(', ');

  // The strip lists only days with events, which can be weeks or months apart,
  // so each chip says its month (and the year when it isn't this one).
  const monthLabel = (date: Date): string => {
    const month = date.toLocaleDateString('es-ES', { month: 'short' }).replace('.', '');
    return date.getFullYear() === new Date().getFullYear() ? month : `${month} ${date.getFullYear()}`;
  };

  const renderCalendarDay = (day: CalendarDay) => {
    const isSelected = toDateKey(day.date) === toDateKey(selectedDate);

    return (
      <TouchableOpacity
        key={toDateKey(day.date)}
        style={[styles.calendarDay, isSelected && styles.calendarDaySelected]}
        onPress={() => setSelectedDate(day.date)}
        accessibilityRole="button"
        accessibilityState={{ selected: isSelected }}
        activeOpacity={0.7}>
        <Text style={styles.calendarDayName}>{day.dayName}</Text>
        <Text style={styles.calendarDayNumber}>{day.dayNumber}</Text>
        <Text style={styles.calendarDayName}>{monthLabel(day.date)}</Text>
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
          {...cardSummary(`${event.title}, ${formatTimeRange(event)}, ${event.location}`, () => handleEventPress(event.id))}>
          <View style={styles.eventArt}>
            <PosterArt id={event.id} imageUrl={event.imageUrl} />
          </View>
          <View style={styles.eventDetails}>
            <Text style={styles.eventTitle} numberOfLines={3}>{event.title}</Text>
            <Text style={styles.eventInfo}>{formatTimeRange(event)}</Text>
            <Text style={styles.eventInfo} numberOfLines={1}>{event.location}</Text>
            {!event.isAccepted && <Text style={styles.pending}>En revisión, solo tú lo ves</Text>}
          </View>
        </View>
        <TouchableOpacity
          style={[styles.attendButton, event.isAttending && styles.attendButtonActive]}
          onPress={() => {
            thud();
            handleAttendEvent(event.id, event.isAttending);
          }}
          accessibilityRole="button"
          accessibilityState={{ selected: event.isAttending }}
          accessibilityLabel={`${event.isAttending ? 'Cancelar asistencia' : 'Asistir'}: ${event.title}`}
          activeOpacity={0.8}>
          {event.isAttending ? <MaterialCommunityIcons name="check" size={18} color={valley.selva} /> : null}
          <Text style={styles.attendButtonText}>{event.isAttending ? 'Asistirás' : 'Asistir'}</Text>
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  // Confesiones happens at night; the whole screen goes dark with it.
  const night = activeTab === 'confesiones';

  return (
    <View style={[styles.container, night && styles.night]}>
      <StatusBar barStyle={night ? 'light-content' : 'dark-content'} backgroundColor={night ? valley.noche : valley.papel} />

      <ScreenHeader
        title="Comunidad"
        dark={night}
        left={
          activeTab === 'eventos' ? (
            <HeaderButton icon="calendar-account" accessibilityLabel="Mis eventos" onPress={() => navigation.navigate('MyEvents')} />
          ) : null
        }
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
        dark={night}
        value={activeTab}
        onChange={setActiveTab}
        segments={[
          { key: 'eventos', label: 'Eventos' },
          { key: 'planes', label: 'Planes' },
          { key: 'confesiones', label: 'Confesiones' },
        ]}
      />

      {/* Confesiones has its own list (paged), so it doesn't go inside the ScrollView */}
      {activeTab === 'confesiones' ? (
        <ConfessionsFeed composeRequest={composeRequest} />
      ) : (
      <ScrollView
        // Each view starts at its top.
        key={activeTab}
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
            <PosterStack events={featuredEvents} details={posterDetails} onOpen={handleEventPress} />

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
                  <ActivityIndicator size="large" color={valley.selva} />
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
  container: { flex: 1, backgroundColor: valley.papel },
  night: { backgroundColor: valley.noche },
  scrollView: { flex: 1 },
  scrollContent: { paddingBottom: 24 },
  segments: { marginHorizontal: 20, marginTop: 4, marginBottom: 16 },

  calendarSection: { paddingTop: 28 },
  calendarTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: valley.tinta,
    paddingHorizontal: 20,
    marginBottom: 12,
    letterSpacing: -0.3,
  },
  calendarContainer: { paddingHorizontal: 20, gap: 8 },
  calendarDay: {
    minWidth: 72,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: colors.white,
    borderRadius: 6,
  },
  calendarDaySelected: { backgroundColor: valley.maiz, borderTopRightRadius: 30 },
  calendarDayName: { fontSize: 13, fontWeight: '600', color: '#33413A' },
  calendarDayNumber: { fontSize: 32, lineHeight: 34, fontWeight: '800', color: valley.tinta, letterSpacing: -1 },

  eventsSection: { paddingHorizontal: 20, paddingTop: 16 },
  eventsList: { gap: 12 },
  eventCard: { backgroundColor: colors.white, borderRadius: 6, borderTopRightRadius: 34, overflow: 'hidden' },
  eventCardContent: { flexDirection: 'row', minHeight: 124 },
  eventArt: { width: 116, alignSelf: 'stretch' },
  eventDetails: { flex: 1, paddingHorizontal: 14, paddingTop: 14, paddingBottom: 60, gap: 2 },
  eventTitle: { fontSize: 20, lineHeight: 21, fontWeight: '800', color: valley.tinta, marginBottom: 4, marginRight: 10 },
  eventInfo: { fontSize: 14, color: '#4C5A53' },
  pending: { fontSize: 13, fontWeight: '700', color: '#A3320F', marginTop: 4 },
  attendButton: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    backgroundColor: valley.maiz,
    borderRadius: 6,
    borderTopRightRadius: 20,
  },
  attendButtonActive: { backgroundColor: '#DCEBE3' },
  attendButtonText: { fontSize: 15, fontWeight: '700', color: valley.tinta },

  loadingContainer: { paddingVertical: 60, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { fontSize: 14, color: '#4C5A53' },
});
