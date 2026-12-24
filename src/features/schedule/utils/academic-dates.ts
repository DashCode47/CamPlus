import { AcademicDate, AcademicDateKind } from '../domain/entities/academic-date.entity';

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

export const KIND_LOOK: Record<AcademicDateKind, { icon: string; color: string }> = {
  HOLIDAY: { icon: 'beach', color: '#79C8F5' },
  BREAK: { icon: 'beach', color: '#79C8F5' },
  CLASSES: { icon: 'school-outline', color: '#FFC629' },
  TERM: { icon: 'book-open-page-variant-outline', color: '#FFC629' },
  GRADES: { icon: 'clipboard-check-outline', color: '#BFE3C8' },
  ENROLLMENT: { icon: 'file-document-edit-outline', color: '#F9B9A9' },
  GRADUATION: { icon: 'certificate-outline', color: '#D9CDF5' },
};

/** The calendar day on this phone, 'YYYY-MM-DD'. Days compare as text. */
export const dayKey = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const parts = (key: string) => key.split('-').map(Number);
const dayNumber = (key: string) => {
  const [y, m, d] = parts(key);
  return Date.UTC(y, m - 1, d) / 86_400_000;
};

/** "8 al 9 feb", "24 dic al 1 ene", "29 mar" */
export const formatDays = ({ startsOn, endsOn }: Pick<AcademicDate, 'startsOn' | 'endsOn'>): string => {
  const [, m1, d1] = parts(startsOn);
  const [, m2, d2] = parts(endsOn);
  if (startsOn === endsOn) {return `${d1} ${MONTHS[m1 - 1]}`;}
  return m1 === m2 ? `${d1} al ${d2} ${MONTHS[m2 - 1]}` : `${d1} ${MONTHS[m1 - 1]} al ${d2} ${MONTHS[m2 - 1]}`;
};

/** "Hoy", "Mañana", "En 12 días"; once it started, how long it still goes on. */
export const whenLabel = ({ startsOn, endsOn }: Pick<AcademicDate, 'startsOn' | 'endsOn'>, today: string): string => {
  const ahead = dayNumber(startsOn) - dayNumber(today);
  if (ahead > 1) {return `En ${ahead} días`;}
  if (ahead === 1) {return 'Mañana';}
  if (startsOn === endsOn) {return 'Hoy';}
  const left = dayNumber(endsOn) - dayNumber(today);
  return left === 0 ? 'Termina hoy' : left === 1 ? 'Termina mañana' : `Quedan ${left} días`;
};

/** Holiday or break that includes that day. */
export const dayOff = (dates: AcademicDate[], day: string): AcademicDate | null =>
  dates.find(d => (d.kind === 'HOLIDAY' || d.kind === 'BREAK') && d.startsOn <= day && day <= d.endsOn) ?? null;

/** What has not ended, nearest first. A whole term under way waits behind what is about to happen. */
export const currentAndNext = (dates: AcademicDate[], today: string): AcademicDate[] => {
  const pending = dates.filter(d => d.endsOn >= today);
  const background = (d: AcademicDate) => d.kind === 'TERM' && d.startsOn < today;
  return [...pending.filter(d => !background(d)), ...pending.filter(background)];
};

/** Sections for the full calendar: "Enero 2027" and its dates. */
export const byMonth = (dates: AcademicDate[]): { title: string; data: AcademicDate[] }[] => {
  const months = new Map<string, AcademicDate[]>();
  for (const date of dates) {
    const [year, month] = parts(date.startsOn);
    const title = `${MONTH_NAMES[month - 1]} ${year}`;
    months.set(title, [...(months.get(title) ?? []), date]);
  }
  return [...months].map(([title, data]) => ({ title, data }));
};
