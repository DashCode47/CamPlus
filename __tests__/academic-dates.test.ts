import { AcademicDate } from '../src/features/schedule/domain/entities/academic-date.entity';
import { byMonth, currentAndNext, dayOff, formatDays, whenLabel } from '../src/features/schedule/utils/academic-dates';

const date = (id: string, kind: AcademicDate['kind'], startsOn: string, endsOn = startsOn): AcademicDate =>
  ({ id, title: id, kind, startsOn, endsOn, period: 'x' });

const vacation = date('vacation', 'BREAK', '2026-12-24', '2027-01-01');
const term = date('term', 'TERM', '2027-01-04', '2027-02-05');
const carnival = date('carnival', 'HOLIDAY', '2027-02-08', '2027-02-09');

describe('academic calendar', () => {
  it('writes the days', () => {
    expect(formatDays(vacation)).toBe('24 dic al 1 ene');
    expect(formatDays(carnival)).toBe('8 al 9 feb');
    expect(formatDays(date('x', 'CLASSES', '2027-03-29'))).toBe('29 mar');
  });

  it('says how far it is, across the new year too', () => {
    expect(whenLabel(term, '2026-12-24')).toBe('En 11 días');
    expect(whenLabel(term, '2027-01-03')).toBe('Mañana');
    expect(whenLabel(vacation, '2026-12-24')).toBe('Quedan 8 días');
    expect(whenLabel(vacation, '2027-01-01')).toBe('Termina hoy');
    expect(whenLabel(date('x', 'CLASSES', '2027-03-29'), '2027-03-29')).toBe('Hoy');
  });

  it('knows the days without classes, first and last included', () => {
    const all = [vacation, term, carnival];
    expect(dayOff(all, '2026-12-24')).toBe(vacation);
    expect(dayOff(all, '2027-01-01')).toBe(vacation);
    expect(dayOff(all, '2027-01-04')).toBeNull();
    expect(dayOff(all, '2027-02-10')).toBeNull();
  });

  it('puts a term under way after what comes next', () => {
    expect(currentAndNext([vacation, term, carnival], '2027-01-20').map(d => d.id)).toEqual(['carnival', 'term']);
  });

  it('groups by month', () => {
    expect(byMonth([vacation, term, carnival]).map(s => s.title)).toEqual(['Diciembre 2026', 'Enero 2027', 'Febrero 2027']);
  });
});
