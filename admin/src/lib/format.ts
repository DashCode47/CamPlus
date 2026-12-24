const TZ = 'America/Guayaquil';

export function formatDate(value?: string | null, withTime = true): string {
  if (!value) return '—';
  // Plain dates (YYYY-MM-DD) are local calendar days, not UTC instants.
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00`) : new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('es-EC', {
    timeZone: TZ,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

export function timeAgo(value?: string | null): string {
  if (!value) return 'nunca';
  const diff = Date.now() - new Date(value).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return 'ahora';
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  const days = Math.round(h / 24);
  if (days < 30) return `hace ${days} d`;
  return formatDate(value, false);
}

export function money(value?: number | null): string {
  if (value == null || value === 0) return 'Gratis / Consultar';
  return `$${Number(value).toFixed(2)}`;
}

/** ISO timestamp -> value for <input type="datetime-local"> in local time. */
export function toLocalInput(value?: string | null): string {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** <input type="datetime-local"> value -> ISO timestamp (or null when empty). */
export function fromLocalInput(value: string): string | null {
  if (!value) return null;
  return new Date(value).toISOString();
}

export function isActiveWindow(start?: string | null, end?: string | null): boolean {
  const now = Date.now();
  if (start && new Date(start).getTime() > now) return false;
  if (end && new Date(end).getTime() <= now) return false;
  return true;
}

export const EVENT_CATEGORIES: Record<string, string> = {
  SOCIAL: 'Social',
  ACADEMIC: 'Académico',
  PRIVATE: 'Privado',
  SPORTS: 'Deportes',
  OTHER: 'Otro',
};

export const PROMOTION_CATEGORIES: Record<string, string> = {
  FOOD: 'Comida',
  DRINKS: 'Bebidas',
  EVENTS: 'Eventos',
  PARTIES: 'Fiestas',
  OTHER: 'Otro',
};

export const PRODUCT_CATEGORIES: Record<string, string> = {
  BOOKS: 'Libros',
  UNIFORMS: 'Uniformes',
  TECHNOLOGY: 'Tecnología',
  HOME: 'Hogar',
  HOUSING: 'Arriendos',
  SERVICES: 'Servicios',
  OTHER: 'Otro',
};

export const JOB_TYPES: Record<string, string> = {
  INTERNSHIP: 'Prácticas',
  PART_TIME: 'Medio tiempo',
  FULL_TIME: 'Tiempo completo',
  FREELANCE: 'Freelance',
};

export const JOB_MODALITIES: Record<string, string> = {
  ONSITE: 'Presencial',
  REMOTE: 'Remoto',
  HYBRID: 'Híbrido',
};

export const ACADEMIC_KINDS: Record<string, string> = {
  HOLIDAY: 'Feriado',
  BREAK: 'Vacaciones',
  CLASSES: 'Clases',
  TERM: 'Parcial',
  GRADES: 'Notas',
  ENROLLMENT: 'Matrícula y trámites',
  GRADUATION: 'Titulación',
};

export const PLAN_CATEGORIES: Record<string, string> = {
  CAFE: '☕ Café',
  FIESTA: '🎉 Fiesta',
  ESTUDIO: '📚 Estudio',
  DEPORTE: '⚽ Deporte',
  CINE: '🎬 Cine',
  MUSICA: '🎵 Música',
  VIAJE: '🚗 Viaje',
  COMIDA: '🍔 Comida',
  VIDEOJUEGOS: '🎮 Videojuegos',
  OTRO: 'Otro',
};

export const REPORT_REASONS: Record<string, string> = {
  ESTAFA: 'Estafa o falso',
  PELIGROSO: 'Peligroso o ilegal',
  ACOSO: 'Acoso',
  ODIO: 'Odio',
  DATOS_PERSONALES: 'Datos personales',
  SEXUAL: 'Sexual',
  MENORES: 'Seguridad infantil',
  SPAM: 'Spam',
  OTRO: 'Otro',
};
