import { CLASS_COLORS, ClassSession } from '../src/features/schedule/domain/entities/class-session.entity';
import { formatLength, freeBefore, inkOn, plotHeight } from '../src/features/schedule/utils/day-plots';

const at = (startTime: string, endTime: string) => ({ startTime, endTime } as ClassSession);

const light = (hex: string) =>
  [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a: string, b: string) => {
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe('day plots', () => {
  it('keeps text readable on every color, the older ones included', () => {
    const older = ['#105A39', '#F7B634', '#2F6FDE', '#E63E2F', '#8E44AD', '#16965D', '#FF9101', '#0F9BB5'];
    [...CLASS_COLORS, ...older].forEach(color => {
      expect(contrast(color, inkOn(color))).toBeGreaterThanOrEqual(4.5);
    });
    expect(inkOn('verde')).toBe('#04130C');
  });

  it('makes longer classes taller, within limits', () => {
    expect(plotHeight(at('07:00', '07:30'))).toBe(96);
    expect(plotHeight(at('07:00', '09:00'))).toBe(136);
    expect(plotHeight(at('07:00', '17:00'))).toBe(212);
  });

  it('finds the free time between classes', () => {
    expect(freeBefore([])).toEqual([]);
    expect(freeBefore([at('07:00', '09:00'), at('09:10', '11:00'), at('12:30', '13:00')])).toEqual([0, 0, 90]);
    // A long class that covers a short one still counts until its own end.
    expect(freeBefore([at('07:00', '12:00'), at('08:00', '09:00'), at('13:00', '14:00')])).toEqual([0, 0, 60]);
  });

  it('writes a length of time', () => {
    expect([45, 60, 90].map(formatLength)).toEqual(['45 min', '1 h', '1 h 30 min']);
  });
});
