import { nextWeekdayAt, planDigests, PlannerInput } from '../src/features/notifications/utils/digest-planner';
import { DEFAULT_NOTIFICATION_PREFS } from '../src/features/notifications/domain/notification-prefs';
import { EventCategory } from '../src/features/events/domain/entities/event.entity';
import { PromotionCategory } from '../src/features/establishments/domain/entities/establishment.entity';

// Wednesday 9 Dec 2026, 12:00 local time.
const NOW = new Date(2026, 11, 9, 12, 0);

const event = (id: string, title: string, start: Date, category = EventCategory.SOCIAL): any => ({
  id, title, category, startTime: start.toISOString(), isFeatured: false,
});
const business = (id: string, name: string, promo?: string): any => ({
  id, name, isActive: true, isFeatured: false,
  promotions: promo ? [{ id: `p-${id}`, title: promo, isActive: true, category: PromotionCategory.FOOD }] : [],
});
const klass = (subject: string, dayOfWeek: number, startTime: string): any => ({ id: subject, subject, dayOfWeek, startTime });

const base = (over: Partial<PlannerInput> = {}): PlannerInput => ({
  now: NOW,
  prefs: DEFAULT_NOTIFICATION_PREFS,
  interests: ['Comida', 'Fiestas'],
  events: [
    event('e1', 'Noche de Networking', new Date(2026, 11, 11, 19)), // Fri
    event('e2', 'Torneo de fútbol', new Date(2026, 11, 13, 10), EventCategory.SPORTS), // Sun
    event('e3', 'Charla martes', new Date(2026, 11, 15, 10)), // next Tue: not this weekend
  ],
  establishments: [business('b1', 'Pizzería Don Luca', '2x1 en pizzas'), business('b2', 'Copiadora', undefined)],
  classes: [klass('Cálculo', 1, '07:00'), klass('Física', 3, '09:00')],
  recentBenefitIds: [],
  ...over,
});

describe('planDigests', () => {
  it('plans the three digests in time order, inside the next 7 days', () => {
    const plan = planDigests(base());
    expect(plan.map(p => p.kind)).toEqual(['weekend_events', 'weekly_preview', 'benefit']);
    expect(plan[0].title).toBe('2 eventos este fin de semana');
    expect(new Date(plan[0].timestamp)).toEqual(new Date(2026, 11, 10, 18)); // Thu 18:00
    expect(plan[1].body).toBe('Mañana empiezas con Cálculo a las 07:00.');
    expect(new Date(plan[1].timestamp)).toEqual(new Date(2026, 11, 13, 19)); // Sun 19:00
    expect(plan[2].title).toBe('Beneficio en Pizzería Don Luca');
    expect(plan[2].establishmentId).toBe('b1');
    plan.forEach(p => expect(p.timestamp - NOW.getTime()).toBeLessThanOrEqual(7 * 86400000));
  });

  it('says nothing when there is nothing worth saying', () => {
    const plan = planDigests(base({ events: [], classes: [], establishments: [business('b2', 'Copiadora')] }));
    expect(plan).toEqual([]);
  });

  it('respects each preference', () => {
    const plan = planDigests(base({ prefs: { ...DEFAULT_NOTIFICATION_PREFS, benefits: false, weekendEvents: false } }));
    expect(plan.map(p => p.kind)).toEqual(['weekly_preview']);
  });

  it('does not repeat a business announced recently', () => {
    const plan = planDigests(base({ recentBenefitIds: ['b1'] }));
    expect(plan.find(p => p.kind === 'benefit')).toBeUndefined();
  });

  it('never plans more than 3 per week', () => {
    expect(planDigests(base()).length).toBeLessThanOrEqual(3);
  });

  it('uses singular copy for a single event', () => {
    const plan = planDigests(base({ events: [event('e1', 'Noche de Networking', new Date(2026, 11, 11, 19))] }));
    const weekend = plan.find(p => p.kind === 'weekend_events')!;
    expect(weekend.title).toBe('Un plan para este fin de semana');
    expect(weekend.body).toBe('Noche de Networking. Mira los detalles.');
  });
});

describe('nextWeekdayAt', () => {
  it('jumps to next week once today\'s time has passed', () => {
    expect(nextWeekdayAt(NOW, 3, 9)).toEqual(new Date(2026, 11, 16, 9)); // Wed 9:00 already passed
    expect(nextWeekdayAt(NOW, 3, 18)).toEqual(new Date(2026, 11, 9, 18)); // later today
  });
});
