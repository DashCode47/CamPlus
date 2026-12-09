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

export const CLASS_COLORS = ['#105A39', '#F7B634', '#2F6FDE', '#E63E2F', '#8E44AD', '#16965D', '#FF9101', '#0F9BB5'];
