import { Event, EventCategory } from '../../events/domain/entities/event.entity';
import {
  Establishment,
  Promotion,
  PromotionCategory,
  isPromotionAvailable,
} from '../../establishments/domain/entities/establishment.entity';

/** Which event categories each interest points to. */
const EVENT_MATCH: Record<string, EventCategory[]> = {
  'Fiestas': [EventCategory.SOCIAL],
  'Música': [EventCategory.SOCIAL],
  'Conocer gente': [EventCategory.SOCIAL],
  'Cine': [EventCategory.SOCIAL],
  'Arte': [EventCategory.SOCIAL],
  'Fotografía': [EventCategory.SOCIAL],
  'Viajes': [EventCategory.SOCIAL],
  'Videojuegos': [EventCategory.SOCIAL],
  'Deportes': [EventCategory.SPORTS],
  'Gimnasio': [EventCategory.SPORTS],
  'Tecnología': [EventCategory.ACADEMIC],
  'Robótica': [EventCategory.ACADEMIC],
  'Lectura': [EventCategory.ACADEMIC],
  'Emprendimiento': [EventCategory.ACADEMIC],
  'Voluntariado': [EventCategory.ACADEMIC, EventCategory.SOCIAL],
};

/** Which promotion categories each interest points to. */
const PROMO_MATCH: Record<string, PromotionCategory[]> = {
  'Comida': [PromotionCategory.FOOD],
  'Conocer gente': [PromotionCategory.FOOD, PromotionCategory.DRINKS],
  'Fiestas': [PromotionCategory.PARTIES, PromotionCategory.DRINKS, PromotionCategory.EVENTS],
  'Música': [PromotionCategory.EVENTS, PromotionCategory.PARTIES],
};

const categoriesFor = <T>(interests: string[], map: Record<string, T[]>) =>
  new Set(interests.flatMap(i => map[i] ?? []));

/** Upcoming events, best match first (interest match, then featured, then soonest). */
export const eventsForYou = (events: Event[], interests: string[], limit = 3, now = new Date()) => {
  const wanted = categoriesFor(interests, EVENT_MATCH);
  return events
    .filter(e => new Date(e.startTime) >= now)
    .map(e => ({ event: e, matches: wanted.has(e.category) }))
    .sort(
      (a, b) =>
        Number(b.matches) * 2 + Number(b.event.isFeatured) - (Number(a.matches) * 2 + Number(a.event.isFeatured)) ||
        new Date(a.event.startTime).getTime() - new Date(b.event.startTime).getTime(),
    )
    .slice(0, limit);
};

/** Partner businesses, those with a matching active promotion first. */
export const benefitsForYou = (establishments: Establishment[], interests: string[], limit = 3) => {
  const wanted = categoriesFor(interests, PROMO_MATCH);
  return establishments
    .map(establishment => {
      const active = (establishment.promotions || []).filter(p => isPromotionAvailable(p));
      const promotion: Promotion | undefined = active.find(p => wanted.has(p.category)) ?? active[0];
      return { establishment, promotion, matches: !!promotion && wanted.has(promotion.category) };
    })
    // Promotions that match first, then any promotion, then featured partners.
    .sort(
      (a, b) =>
        Number(b.matches) * 4 + Number(!!b.promotion) * 2 + Number(b.establishment.isFeatured) -
        (Number(a.matches) * 4 + Number(!!a.promotion) * 2 + Number(a.establishment.isFeatured)),
    )
    .slice(0, limit);
};

const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** "Vie 12 dic · 21:00", or only the day when the hour is unknown. */
export const formatEventDate = (iso: string, allDay = false) => {
  const d = new Date(iso);
  const day = `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
  if (allDay) {return day;}
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${day} · ${hh}:${mm}`;
};
