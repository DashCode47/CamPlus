import { formatUSD } from '../../../core/utils/monetization';
import { Trip, TripRequest } from '../domain/entities/trip.entity';
import { UpdateTripData } from '../domain/repositories/trip.repository';

const two = (n: number) => String(n).padStart(2, '0');

/** "17:30". */
export const formatTime = (value: string | Date): string => {
  const date = new Date(value);
  return `${date.getHours()}:${two(date.getMinutes())}`;
};

/** "Hoy", "Mañana" or "vie, 12 ene"; with the year when it is another one. */
export const formatDay = (value: string | Date, now: Date = new Date()): string => {
  const date = new Date(value);
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (date.toDateString() === now.toDateString()) {return 'Hoy';}
  if (date.toDateString() === tomorrow.toDateString()) {return 'Mañana';}
  return date.toLocaleDateString('es-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : null),
  });
};

/** Drivers may leave the price empty: that is a voluntary contribution, not "$0". */
export const formatTripPrice = (price?: number | null): string => (price ? formatUSD(price) : 'Aporte voluntario');

export const freeSeats = (n: number): string =>
  n <= 0 ? 'Sin puestos libres' : n === 1 ? 'Queda 1 puesto' : `Quedan ${n} puestos`;

export const requestsWith = (trip: Trip, status: TripRequest['status']): TripRequest[] =>
  trip.requests?.filter(r => r.status === status) ?? [];

export const hasLeft = (trip: Pick<Trip, 'departureTime'>, now: Date = new Date()): boolean =>
  new Date(trip.departureTime) <= now;

/** Only who was accepted rates the driver, once, and after the trip leaves. Null when it does not apply. */
export const ratingState = (trip: Trip, userId?: string, now: Date = new Date()): 'open' | 'done' | null => {
  const went = requestsWith(trip, 'ACCEPTED').some(r => r.passengerId === userId);
  if (!userId || !went || trip.status === 'CANCELLED' || !hasLeft(trip, now)) {return null;}
  return trip.ratedByMe || trip.ratings?.some(r => r.raterId === userId) ? 'done' : 'open';
};

/** Average of what passengers rated, or null when nobody has. */
export const driverRating = (trip: Trip): string | null => {
  if (trip.driver.averageRating) {return trip.driver.averageRating.toFixed(1);}
  if (!trip.ratings?.length) {return null;}
  return (trip.ratings.reduce((sum, r) => sum + r.rating, 0) / trip.ratings.length).toFixed(1);
};

/** The next half hour, to start a new trip on. */
export const nextHalfHour = (now: Date = new Date()): Date => {
  const date = new Date(now);
  date.setMinutes(now.getMinutes() < 30 ? 30 : 60, 0, 0);
  return date;
};

/** Moves the day keeping the time. Stays put instead of going before today. */
export const shiftDay = (date: Date, by: { days?: number; months?: number }, now: Date = new Date()): Date => {
  const next = new Date(date);
  if (by.months) {
    // January 31 plus a month is the last of February, not March 3.
    const day = next.getDate();
    next.setDate(1);
    next.setMonth(next.getMonth() + by.months);
    next.setDate(Math.min(day, new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate()));
  }
  if (by.days) {next.setDate(next.getDate() + by.days);}
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  return next < today ? date : next;
};

/** Moves the clock around without changing the day. Minutes go in steps, on the step. */
export const shiftTime = (date: Date, by: { hours?: number; minutes?: number }): Date => {
  const next = new Date(date);
  if (by.hours) {next.setHours((next.getHours() + by.hours + 24) % 24);}
  if (by.minutes) {
    const step = Math.abs(by.minutes);
    const slot = by.minutes > 0 ? Math.floor(next.getMinutes() / step) + 1 : Math.ceil(next.getMinutes() / step) - 1;
    next.setMinutes((slot * step + 60) % 60, 0, 0);
  }
  return next;
};

/** Route, time or price: what an accepted passenger agreed to. */
export const changesAgreement = (data: UpdateTripData) =>
  [data.origin, data.destination, data.departureTime, data.price].some(value => value !== undefined);
