import { valley } from '../../../../config/colors';
import { Plan, PlanCategory, PlanParticipantStatus, PlanStatus } from '../../domain/entities/plan.entity';

/** Label, emoji, icon and colors (`ink` is read on `color`) for each plan category, shared by every plan screen. */
export const PLAN_CATEGORIES: Record<PlanCategory, { label: string; emoji: string; icon: string; tint: string; color: string; ink: string }> = {
  [PlanCategory.DEPORTE]: { label: 'Deporte', emoji: '⚽', icon: 'soccer', tint: '#D1FAE5', color: valley.selva, ink: '#FFFFFF' },
  [PlanCategory.CAFE]: { label: 'Café', emoji: '☕', icon: 'coffee', tint: '#FEF3C7', color: valley.maiz, ink: valley.noche },
  [PlanCategory.ESTUDIO]: { label: 'Estudio', emoji: '📚', icon: 'book-open-variant', tint: '#DBEAFE', color: valley.cielo, ink: valley.noche },
  [PlanCategory.COMIDA]: { label: 'Comida', emoji: '🍕', icon: 'food', tint: '#FEE2E2', color: valley.achiote, ink: valley.noche },
  [PlanCategory.FIESTA]: { label: 'Fiesta', emoji: '🎉', icon: 'party-popper', tint: '#FCE7F3', color: '#B81B52', ink: '#FFFFFF' },
  [PlanCategory.CINE]: { label: 'Cine', emoji: '🎬', icon: 'movie-open', tint: '#E0E7FF', color: valley.noche, ink: '#FFFFFF' },
  [PlanCategory.MUSICA]: { label: 'Música', emoji: '🎵', icon: 'music', tint: '#FAE8FF', color: '#FFA9C6', ink: valley.noche },
  [PlanCategory.VIDEOJUEGOS]: { label: 'Videojuegos', emoji: '🎮', icon: 'controller-classic', tint: '#DCFCE7', color: '#5DBB63', ink: valley.noche },
  [PlanCategory.VIAJE]: { label: 'Viaje', emoji: '✈️', icon: 'airplane', tint: '#FED7AA', color: '#FFA864', ink: valley.noche },
  [PlanCategory.OTRO]: { label: 'Otro', emoji: '⭐', icon: 'star-outline', tint: '#E5E7EB', color: '#C9D6D0', ink: valley.noche },
};

export const categoryMeta = (category?: string) =>
  PLAN_CATEGORIES[category as PlanCategory] ?? PLAN_CATEGORIES[PlanCategory.OTRO];

const pad = (n: number) => n.toString().padStart(2, '0');

/**
 * Local calendar day as YYYY-MM-DD. Do not use toISOString(): it is UTC, so in
 * Ecuador (UTC-5) a plan created after 19:00 would be saved for the next day.
 */
export const toDateKey = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/**
 * Plan dates are plain days (YYYY-MM-DD). new Date('2026-04-16') reads them as
 * UTC midnight, which shows as the 15th in Ecuador, so build a local date instead.
 */
export const parsePlanDate = (dateKey: string): Date => {
  const [y, m, d] = dateKey.slice(0, 10).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

export const addDays = (d: Date, days: number): Date => {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  copy.setDate(copy.getDate() + days);
  return copy;
};

export const formatPlanTime = (time?: string | null): string => (time ? time.slice(0, 5) : '');

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "Hoy", "Mañana", or "Viernes 12 dic" for headings. */
export const dayHeading = (dateKey: string, now: Date = new Date()): string => {
  if (dateKey === toDateKey(now)) {return 'Hoy';}
  if (dateKey === toDateKey(addDays(now, 1))) {return 'Mañana';}
  const d = parsePlanDate(dateKey);
  return capitalize(d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' }).replace(',', ''));
};

/** "Hoy", "Mañana", or "Vie 12" for compact chips. */
export const dayShort = (dateKey: string, now: Date = new Date()): string => {
  if (dateKey === toDateKey(now)) {return 'Hoy';}
  if (dateKey === toDateKey(addDays(now, 1))) {return 'Mañana';}
  const d = parsePlanDate(dateKey);
  const weekday = d.toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', '');
  return `${capitalize(weekday)} ${d.getDate()}`;
};

/** Active plan whose day has not passed yet. */
export const isUpcomingPlan = (plan: Plan, now: Date = new Date()): boolean =>
  plan.status === PlanStatus.ACTIVE && plan.date.slice(0, 10) >= toDateKey(now);

export const spotsLeft = (plan: Plan): number | null =>
  plan.maxParticipants ? Math.max(plan.maxParticipants - (plan.participantsCount || 0), 0) : null;

/** Groups plans (already sorted by date and time) under their day. */
export const groupPlansByDay = (plans: Plan[]): { dateKey: string; plans: Plan[] }[] => {
  const groups: { dateKey: string; plans: Plan[] }[] = [];
  for (const plan of plans) {
    const key = plan.date.slice(0, 10);
    const last = groups[groups.length - 1];
    if (last && last.dateKey === key) {last.plans.push(plan);}
    else {groups.push({ dateKey: key, plans: [plan] });}
  }
  return groups;
};

/** Join requests still waiting for the organizer's answer. */
export const pendingRequests = (plan: Plan): number =>
  (plan.participants ?? []).filter(p => p.leftAt === null && p.status === PlanParticipantStatus.PENDING).length;

export const requestsLabel = (n: number): string => (n === 1 ? '1 solicitud' : `${n} solicitudes`);

export const spotsLabel = (plan: Plan): string => {
  const left = spotsLeft(plan);
  if (left === null) {return 'Sin límite de cupos';}
  if (left === 0) {return 'Sin cupos';}
  return left === 1 ? 'Queda 1 cupo' : `Quedan ${left} cupos`;
};

/** Why nobody can join any more, or null while the plan is still on. */
export const closedLabel = (plan: Plan, now: Date = new Date()): 'Cancelado' | 'Finalizado' | null => {
  if (plan.status === PlanStatus.CANCELLED) {return 'Cancelado';}
  return isUpcomingPlan(plan, now) ? null : 'Finalizado';
};
