import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Text } from '../../../../components/ui/Text';
import { valley } from '../../../../config/colors';
import { cardSummary } from '../../../../core/utils/a11y';
import { PriceTag } from '../../../marketplace/presentation/components/PriceTag';
import { Trip } from '../../domain/entities/trip.entity';
import { driverRating, formatDay, formatTime, formatTripPrice, freeSeats, requestsWith } from '../../utils/trip-format';
import { lightAt } from '../../utils/route-art';
import { Avatar } from './Avatar';
import { RouteMap } from './RouteMap';
import { Seats } from './Seats';

const MAP_HEIGHT = 96;

interface TripAction {
  label: string;
  onPress: () => void;
  /** Yellow for what the student came to do, quiet for the rest. */
  primary?: boolean;
  disabled?: boolean;
}

interface Props {
  trip: Trip;
  width: number;
  onPress: () => void;
  action?: TripAction;
  /** What is going on with it ("2 solicitudes", "Aceptado"). `alert` when it waits for the student. */
  status?: { label: string; alert?: boolean };
  /** The student's own trip: shows who is coming instead of who drives. */
  own?: boolean;
  /** Already left or cancelled. */
  past?: boolean;
}

/** A trip as its route over the valley: when, from where to where, how much and which seats are free. */
export const TripCard: React.FC<Props> = ({ trip, width, onPress, action, status, own, past }) => {
  const rating = driverRating(trip);
  const accepted = own ? requestsWith(trip, 'ACCEPTED') : [];
  const seats = freeSeats(trip.availableSeats);
  const time = formatTime(trip.departureTime);
  const day = formatDay(trip.departureTime);
  const price = formatTripPrice(trip.price);
  const date = new Date(trip.departureTime);
  const light = lightAt(date);

  return (
    <TouchableOpacity style={[styles.card, { width }, past && styles.past]} onPress={onPress} activeOpacity={0.88} accessible={false}>
      <RouteMap id={trip.id} width={width} height={MAP_HEIGHT} date={date} />
      <PriceTag price={price} style={styles.price} />

      <View style={styles.body}>
        <View
          {...cardSummary(
            [
              `${own ? 'Tu viaje de' : 'De'} ${trip.origin} a ${trip.destination}`,
              `${day} a las ${time}`, price, seats,
              own ? null : `con ${trip.driver.name}`,
              status?.label,
            ].filter(Boolean).join(', '),
            onPress,
          )}>
          <View style={styles.when}>
            <Text style={styles.time}>{time}</Text>
            <Text style={styles.day}>{day}</Text>
            {status ? <Text style={[styles.status, status.alert && styles.statusAlert]}>{status.label}</Text> : null}
          </View>
          <View style={styles.place}>
            <View style={[styles.pin, { backgroundColor: light.start }]} />
            <Text style={styles.placeText} numberOfLines={2}>{trip.origin}</Text>
          </View>
          <View style={styles.place}>
            <View style={[styles.pin, { backgroundColor: light.end }]} />
            <Text style={styles.placeText} numberOfLines={2}>{trip.destination}</Text>
          </View>
        </View>

        {own ? (
          accepted.length > 0 ? (
            <View style={styles.people}>
              {accepted.slice(0, 4).map(r => <Avatar key={r.id} name={r.passenger.name} url={r.passenger.avatarUrl} size={36} />)}
              <Text style={styles.career}>{accepted.length === 1 ? 'Va 1 pasajero' : `Van ${accepted.length} pasajeros`}</Text>
            </View>
          ) : null
        ) : (
          <View style={styles.people}>
            <Avatar name={trip.driver.name} url={trip.driver.avatarUrl} size={40} />
            <View style={styles.flex}>
              <Text style={styles.name} numberOfLines={1}>{trip.driver.name}</Text>
              <Text style={styles.career} numberOfLines={1}>{trip.driver.career || 'Estudiante'}</Text>
            </View>
            {rating ? (
              <View style={styles.rating} accessible accessibilityLabel={`Calificación ${rating}`}>
                <MaterialCommunityIcons name="star" size={16} color={valley.selva} />
                <Text style={styles.name}>{rating}</Text>
              </View>
            ) : null}
          </View>
        )}

        <View style={styles.footer}>
          <View style={styles.flex}>
            <Seats taken={accepted.length} free={trip.availableSeats} />
            <Text style={styles.seats}>{seats}</Text>
          </View>
          {action ? (
            <TouchableOpacity
              style={[styles.action, action.primary && styles.actionPrimary]}
              onPress={action.onPress}
              disabled={action.disabled}
              hitSlop={6}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityState={{ disabled: !!action.disabled }}
              accessibilityLabel={`${action.label}: ${trip.origin} a ${trip.destination}`}>
              <Text style={[styles.actionText, action.primary && styles.actionTextPrimary]}>{action.label}</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 6, borderTopRightRadius: 40, overflow: 'hidden' },
  past: { opacity: 0.65 },
  price: { position: 'absolute', right: 14, top: MAP_HEIGHT - 20 },
  body: { padding: 18, paddingTop: 16, gap: 14 },
  when: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 10, marginBottom: 8 },
  time: { fontSize: 46, lineHeight: 48, fontWeight: '800', color: valley.tinta, letterSpacing: -1.5 },
  day: { fontSize: 18, fontWeight: '700', color: valley.tinta },
  status: { fontSize: 14, fontWeight: '700', color: valley.selva },
  statusAlert: { color: '#A3320F' },
  place: { flexDirection: 'row', gap: 10, marginTop: 4 },
  pin: { width: 12, height: 12, borderRadius: 6, marginTop: 5 },
  placeText: { flex: 1, fontSize: 17, lineHeight: 22, fontWeight: '600', color: valley.tinta },
  people: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { fontSize: 15, fontWeight: '700', color: valley.tinta },
  career: { fontSize: 14, color: '#4C5A53' },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  footer: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  seats: { fontSize: 14, fontWeight: '600', color: valley.selva, marginTop: 6 },
  action: {
    minHeight: 44,
    minWidth: 110,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    borderBottomRightRadius: 22,
    backgroundColor: '#E9EFEC',
  },
  actionPrimary: { backgroundColor: valley.maiz },
  actionText: { fontSize: 16, fontWeight: '700', color: '#33413A' },
  actionTextPrimary: { color: valley.tinta },
});
