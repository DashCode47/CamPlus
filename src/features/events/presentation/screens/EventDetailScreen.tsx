import React, { useCallback, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  StatusBar,
  ImageBackground,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect, useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ReportLink } from '../../../reports/presentation/components/ReportLink';
import { BlockLink } from '../../../blocks/presentation/components/BlockLink';
import { useAuthStore } from '../../../auth/presentation/store/auth.store';
import { PosterArt } from '../posters/EventPoster';
import { paletteFor } from '../posters/poster-art';
import { webLink } from '../../../../core/utils/web-link';
import { analytics } from '../../../../services/analytics.service';
import { thud } from '../../../../core/utils/haptics';
import { colors, valley } from '../../../../config/colors';
import { useEventStore } from '../store/event.store';
import { EventCategory, Event } from '../../domain/entities/event.entity';
import { allDayLabel } from '../utils/all-day';
import { EventStackParamList } from '../../../../navigation/types';
import LinearGradient from 'react-native-linear-gradient';
import { useHideNavbar } from '../../../../hooks/useHideNavbar';
import { useReturnToTab } from '../../../../hooks/useReturnToTab';
import { shareLink } from '../../../../services/deep-links';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { Button } from '../../../../components/ui/Button';
import { Text } from '../../../../components/ui/Text';
import { showDialog } from '../../../../components/Dialog';

type EventDetailScreenRouteProp = RouteProp<EventStackParamList, 'EventDetail'>;

export const EventDetailScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<EventStackParamList, 'EventDetail'>>();
  const route = useRoute<EventDetailScreenRouteProp>();
  const insets = useSafeAreaInsets();
  const { eventId, returnTab } = route.params;
  useReturnToTab(returnTab);

  const { fetchEventById, attendEvent, cancelAttendance, deleteEvent } = useEventStore();

  const [event, setEvent] = useState<Event | null>(null);
  const userId = useAuthStore(s => s.user?.id);
  const [loading, setLoading] = useState(true);
  const [attendingLoading, setAttendingLoading] = useState(false);

  useHideNavbar(true);

  // Also on coming back, so an edit shows at once.
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      fetchEventById(eventId).then(result => {
        if (!alive) {return;}
        if (result) {setEvent(result);}
        setLoading(false);
      });
      return () => { alive = false; };
    }, [eventId, fetchEventById]),
  );

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getCategoryLabel = (category: EventCategory) => {
    switch (category) {
      case EventCategory.ACADEMIC: return 'Académico';
      case EventCategory.SPORTS: return 'Deportivo';
      case EventCategory.SOCIAL: return 'Social';
      case EventCategory.PRIVATE: return 'Privado';
      case EventCategory.OTHER: return 'Otro';
      default: return 'Evento';
    }
  };

  // Text plus a link that opens the event in CamPlus (or a page with the stores).
  const handleShare = () => {
    if (!event) return;
    const when = event.isAllDay ? formatDate(event.startTime) : `${formatDate(event.startTime)} · ${formatTime(event.startTime)}`;
    const lines = [
      event.title,
      [when, event.location].filter(Boolean).join(' · '),
    ];
    shareLink({ kind: 'event', id: event.id }, lines.join('\n'));
  };

  const handleMapPress = () => {
    if (event?.location) {
      const encodedLocation = encodeURIComponent(event.location);
      const url = `https://www.google.com/maps/search/?api=1&query=${encodedLocation}`;
      Linking.openURL(url);
    }
  };

  const changeAttendance = async () => {
    if (!event) return;

    setAttendingLoading(true);
    const success = event.isAttending
      ? await cancelAttendance(event.id)
      : await attendEvent(event.id);

    if (success) {
      // Refresh local state
      const updatedEvent = await fetchEventById(event.id);
      if (updatedEvent) setEvent(updatedEvent);
    } else {
      showDialog('No se guardó el cambio', 'Revisa tu conexión e intenta de nuevo.');
    }
    setAttendingLoading(false);
  };

  const confirmCancel = () =>
    showDialog('¿Cancelar tu asistencia?', 'Puedes volver a apuntarte cuando quieras.', [
      { text: 'Seguir asistiendo', style: 'cancel' },
      { text: 'Cancelar asistencia', style: 'destructive', onPress: changeAttendance },
    ]);

  const confirmDelete = () => {
    if (!event) return;
    showDialog(
      '¿Eliminar este evento?',
      event.attendeesCount > 0
        ? `Se borra para siempre. Quienes confirmaron (${event.attendeesCount}) ya no lo verán y no reciben aviso.`
        : 'Se borra para siempre.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            if (await deleteEvent(event)) {navigation.goBack();}
            else {showDialog('No se pudo eliminar', 'Revisa tu conexión e intenta de nuevo.');}
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={valley.selva} />
        </View>
      </View>
    );
  }

  if (!event) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Evento" onBack={() => navigation.goBack()} />
        <EmptyState
          icon="calendar-remove-outline"
          title="Este evento ya no está disponible"
          text="Puede que lo hayan quitado o que no tengas conexión."
          action={{ label: 'Volver', onPress: () => navigation.goBack() }}
        />
      </View>
    );
  }

  // Same day: only the time. Otherwise the day too ("2 ene, 14:00").
  const sameDay = event.endTime && new Date(event.endTime).toDateString() === new Date(event.startTime).toDateString();
  const endsAt = event.endTime
    ? sameDay
      ? formatTime(event.endTime)
      : `${new Date(event.endTime).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}, ${formatTime(event.endTime)}`
    : null;

  const palette = paletteFor(event.id);

  // Nothing left to buy once it is over. Without an end time, it counts until the day ends.
  const over = event.endTime
    ? new Date(event.endTime) < new Date()
    : new Date(event.startTime).setHours(23, 59, 59) < Date.now();
  const tickets = over ? null : webLink(event.ticketUrl);
  // Imported events hang from an administrator who neither organizes nor edits them here.
  const source = event.sourceName ? { name: event.sourceName, link: webLink(event.sourceUrl) } : null;
  const mine = !source && event.creatorId === userId;
  const openSource = () => {
    if (!source?.link) {return;}
    const { url } = source.link;
    Linking.openURL(url).catch(() => showDialog('No se pudo abrir el enlace', url));
  };
  const openTickets = () => {
    if (!tickets) {return;}
    analytics.trackContact('EVENT', event.id);
    Linking.openURL(tickets.url).catch(() => showDialog('No se pudo abrir el enlace', tickets.url));
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}>

        {/* Hero Image */}
        <View style={styles.heroContainer}>
          {event.imageUrl ? (
            <ImageBackground
              source={{ uri: event.imageUrl }}
              style={styles.heroImage}
              resizeMode="cover">
              <LinearGradient
                colors={['rgba(0,0,0,0.35)', 'transparent', 'transparent']}
                style={StyleSheet.absoluteFillObject}
              />
            </ImageBackground>
          ) : (
            <View style={styles.heroImage}>
              <PosterArt id={event.id} imageUrl={null} />
            </View>
          )}
        </View>

        {/* The poster's band, unfolded: same colors as in the pile it came from. */}
        <View style={[styles.band, { backgroundColor: palette.background }]}>
          <View style={styles.dateRow}>
            <Text style={[styles.day, { color: palette.ink }]}>{new Date(event.startTime).getDate()}</Text>
            <View style={styles.flex}>
              <Text style={[styles.month, { color: palette.ink }]}>
                {new Date(event.startTime).toLocaleDateString('es-ES', { month: 'long' })}
              </Text>
              <Text style={[styles.time, { color: palette.ink }]}>
                {event.isAllDay ? allDayLabel(event.startTime, event.endTime) : `${formatTime(event.startTime)}${endsAt ? ` a ${endsAt}` : ''}`}
              </Text>
            </View>
          </View>
          <Text style={[styles.eventTitle, { color: palette.ink }]} accessibilityRole="header">{event.title}</Text>
          <Text style={[styles.bandText, { color: palette.ink }]}>
            {[
              getCategoryLabel(event.category),
              event.attendeesCount > 0
                ? `${event.attendeesCount} ${event.attendeesCount === 1 ? 'asistente confirmado' : 'asistentes confirmados'}`
                : null,
            ].filter(Boolean).join(', ')}
          </Text>
        </View>

        <View style={styles.contentCard}>
          {!event.isAccepted && (
            <View style={styles.pendingNotice}>
              <MaterialCommunityIcons name="clock-outline" size={20} color="#A3320F" />
              <Text style={styles.pendingNoticeText}>
                En revisión. Solo tú lo ves hasta que lo aprueben; después aparecerá para todos.
              </Text>
            </View>
          )}

          {/* Description */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Descripción</Text>
            <Text style={styles.descriptionText}>
              {event.description || 'No hay descripción disponible.'}
            </Text>
          </View>

          {/* Tickets: with a link, where to get them; without one, only the price */}
          {tickets ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Entradas</Text>
              <TouchableOpacity
                style={styles.place}
                onPress={openTickets}
                accessibilityRole="link"
                accessibilityLabel={`${event.price > 0 ? 'Comprar' : 'Conseguir'} entradas en ${tickets.site}`}
                activeOpacity={0.8}>
                <View style={[styles.pin, styles.ticketPin]}>
                  <MaterialCommunityIcons name="ticket-outline" size={28} color={colors.white} />
                </View>
                <View style={styles.placeInfo}>
                  <Text style={styles.placeText}>{event.price > 0 ? 'Comprar entradas' : 'Conseguir entradas'}</Text>
                  <Text style={styles.organizerLabel} numberOfLines={1}>{tickets.site}</Text>
                </View>
                {event.price > 0 ? <Text style={styles.ticketPrice}>${event.price.toFixed(2)}</Text> : null}
                <MaterialCommunityIcons name="open-in-new" size={20} color={valley.selva} />
              </TouchableOpacity>
            </View>
          ) : event.price > 0 ? (
            <View style={styles.priceRow}>
              <MaterialCommunityIcons name="ticket-outline" size={20} color={valley.selva} />
              <Text style={styles.priceLabel}>Entrada:</Text>
              <Text style={styles.priceValue}>${event.price.toFixed(2)}</Text>
            </View>
          ) : null}

          {/* Map Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Ubicación</Text>
            <TouchableOpacity
              style={styles.place}
              onPress={handleMapPress}
              accessibilityRole="button"
              accessibilityLabel={`${event.location}, abrir en Maps`}
              activeOpacity={0.8}>
              <View style={styles.pin}>
                <MaterialCommunityIcons name="map-marker" size={28} color={valley.tinta} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.placeText}>{event.location}</Text>
                <Text style={styles.organizerLabel}>Abrir en Maps</Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Where it was published, or who organizes it */}
          {source ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Fuente</Text>
              <TouchableOpacity
                style={styles.place}
                onPress={openSource}
                disabled={!source.link}
                accessibilityRole="link"
                accessibilityLabel={`${source.name}, ver la publicación original`}
                activeOpacity={0.8}>
                <View style={styles.pin}>
                  <MaterialCommunityIcons name="web" size={28} color={valley.tinta} />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.placeText}>{source.name}</Text>
                  <Text style={styles.organizerLabel}>Confirma ahí la hora y los cambios</Text>
                </View>
                <MaterialCommunityIcons name="open-in-new" size={20} color={valley.selva} />
              </TouchableOpacity>
            </View>
          ) : (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Organizador</Text>
            <View style={styles.organizerCard}>
              <View style={styles.organizerAvatar}>
                {event.creator.avatarUrl ? (
                  <Image
                    source={{ uri: event.creator.avatarUrl }}
                    style={styles.organizerAvatarImage}
                  />
                ) : (
                  <MaterialCommunityIcons name="account" size={28} color={valley.selva} />
                )}
              </View>
              <View style={styles.organizerInfo}>
                <Text style={styles.organizerName}>{event.creator.name}</Text>
                <Text style={styles.organizerLabel}>
                  {event.creator.career || 'Organizador'}
                </Text>
              </View>
            </View>
          </View>
          )}
          {mine && (
            <View style={styles.ownerActions}>
              <Button
                label="Editar"
                icon="pencil-outline"
                variant="secondary"
                onPress={() => navigation.navigate('CreateEvent', { event })}
                style={styles.ownerAction}
              />
              <Button label="Eliminar" icon="trash-can-outline" variant="danger" onPress={confirmDelete} style={styles.ownerAction} />
            </View>
          )}
          {!mine && (
            <View>
              <ReportLink target="EVENT" id={event.id} style={styles.report} />
              {event.creatorId && !source ? (
                <BlockLink person={{ id: event.creatorId, name: event.creator.name }} onBlocked={navigation.goBack} />
              ) : null}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Outside the scroll, so there is always a way back */}
      <View style={[styles.heroButtonsRow, { top: insets.top + 12 }]} pointerEvents="box-none">
        <TouchableOpacity
          style={styles.heroButton}
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Volver">
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.white} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.heroButton}
          onPress={handleShare}
          accessibilityRole="button"
          accessibilityLabel="Compartir">
          <MaterialCommunityIcons name="share-variant" size={20} color={colors.white} />
        </TouchableOpacity>
      </View>

      {/* Fixed Bottom Bar */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
        {event.isAttending ? (
          // The state and the way out are apart, so nobody cancels by touching the state.
          <View style={styles.attending}>
            <MaterialCommunityIcons name="check-circle" size={24} color={valley.selva} />
            <Text style={styles.attendingText}>Asistirás</Text>
            {attendingLoading ? (
              <ActivityIndicator color={valley.selva} />
            ) : (
              <TouchableOpacity style={styles.cancelLink} onPress={confirmCancel} accessibilityRole="button">
                <Text style={styles.cancelLinkText}>Cancelar asistencia</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <TouchableOpacity
            style={styles.attendButton}
            onPress={() => {
              thud();
              changeAttendance();
            }}
            disabled={attendingLoading}
            accessibilityRole="button"
            activeOpacity={0.85}>
            {attendingLoading ? (
              <ActivityIndicator size="small" color={valley.tinta} />
            ) : (
              <>
                <MaterialCommunityIcons name="ticket-confirmation-outline" size={22} color={valley.tinta} />
                <Text style={styles.attendButtonText}>Asistir</Text>
              </>
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: valley.papel,
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  ownerActions: { flexDirection: 'row', gap: 12, marginTop: 24 },
  ownerAction: { flex: 1, paddingHorizontal: 10 },
  attending: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  attendingText: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.primary },
  cancelLink: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 8 },
  cancelLinkText: { fontSize: 15, fontWeight: '600', color: '#B42318' },

  // Hero
  heroContainer: {
    position: 'relative',
    width: '100%',
    height: 380,
  },
  heroImage: {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
  },
  heroButtonsRow: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroButton: {
    width: 44,
    height: 44,
    borderRadius: 6,
    borderTopRightRadius: 22,
    backgroundColor: valley.tinta,
    justifyContent: 'center',
    alignItems: 'center',
  },

  flex: { flex: 1 },
  band: { paddingHorizontal: 22, paddingTop: 18, paddingBottom: 26, borderBottomRightRadius: 64 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  day: { fontSize: 72, lineHeight: 72, fontWeight: '800', letterSpacing: -3 },
  month: { fontSize: 24, lineHeight: 26, fontWeight: '700' },
  time: { fontSize: 17, fontWeight: '600', marginTop: 2 },
  eventTitle: { fontSize: 36, lineHeight: 36, fontWeight: '800', letterSpacing: -0.7, marginTop: 6, marginRight: 24 },
  bandText: { fontSize: 15, fontWeight: '600', marginTop: 12, marginRight: 24 },
  contentCard: { paddingHorizontal: 22, paddingTop: 4, paddingBottom: 24 },
  pendingNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFE3D6',
    borderRadius: 6,
    padding: 14,
    marginTop: 20,
  },
  pendingNoticeText: { flex: 1, fontSize: 14, lineHeight: 19, fontWeight: '500', color: '#7A2508' },

  // Sections
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.3,
    color: valley.tinta,
    marginBottom: 10,
  },

  // Description
  descriptionText: {
    fontSize: 16,
    lineHeight: 24,
    color: '#33413A',
  },

  // Price
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    backgroundColor: `${colors.primary}10`,
    borderRadius: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  priceLabel: {
    fontSize: 14,
    color: '#666',
  },
  priceValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },

  place: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.white, borderRadius: 6, borderTopRightRadius: 34, overflow: 'hidden', paddingRight: 22 },
  pin: { width: 72, minHeight: 72, alignSelf: 'stretch', backgroundColor: valley.maiz, alignItems: 'center', justifyContent: 'center' },
  ticketPin: { backgroundColor: valley.selva },
  placeInfo: { flex: 1, paddingVertical: 12 },
  ticketPrice: { fontSize: 22, fontWeight: '800', color: valley.tinta },
  placeText: { fontSize: 16, fontWeight: '600', color: valley.tinta },

  // Organizer
  report: { marginTop: 16 },
  organizerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.white,
    borderRadius: 6,
    padding: 14,
  },
  organizerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: `${colors.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  organizerAvatarImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  organizerInfo: {
    flex: 1,
  },
  organizerName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  organizerLabel: {
    fontSize: 13,
    color: '#4C5A53',
    marginTop: 2,
  },

  // Bottom Bar
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.white,
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
  },
  attendButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: valley.maiz,
    borderRadius: 6,
    borderTopRightRadius: 28,
    paddingVertical: 16,
  },
  attendButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.primaryDark,
  },
});
