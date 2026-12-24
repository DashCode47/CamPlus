/** ISO day of week: 1 = lunes … 7 = domingo. */
export type DayOfWeek = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface ClassSession {
  id: string;
  subject: string;
  dayOfWeek: DayOfWeek;
  /** "HH:MM", 24h. */
  startTime: string;
  /** "HH:MM", 24h. */
  endTime: string;
  classroom: string | null;
  teacher: string | null;
  color: string;
}

export type ClassSessionInput = Omit<ClassSession, 'id'>;

export const DAY_LABELS: Record<DayOfWeek, string> = {
  1: 'Lunes',
  2: 'Martes',
  3: 'Miércoles',
  4: 'Jueves',
  5: 'Viernes',
  6: 'Sábado',
  7: 'Domingo',
};

export const DAY_SHORT_LABELS: Record<DayOfWeek, string> = {
  1: 'Lun',
  2: 'Mar',
  3: 'Mié',
  4: 'Jue',
  5: 'Vie',
  6: 'Sáb',
  7: 'Dom',
};

/** What can be picked. Classes saved with older colors keep theirs. */
export const CLASS_COLOR_NAMES: Record<string, string> = {
  '#0B4A33': 'verde selva',
  '#FFC629': 'maíz',
  '#79C8F5': 'cielo',
  '#F2552C': 'achiote',
  '#B81B52': 'buganvilla',
  '#17153B': 'noche',
  '#5DBB63': 'verde claro',
  '#FFA9C6': 'rosado',
};
export const CLASS_COLORS = Object.keys(CLASS_COLOR_NAMES);
