import { Plan } from '../src/features/events/domain/entities/plan.entity';
import { closedLabel, spotsLabel } from '../src/features/events/presentation/utils/plan-format';

const plan = (over: Partial<Plan>) => ({ status: 'ACTIVE', date: '2026-12-24', maxParticipants: 4, participantsCount: 1, ...over } as Plan);
const now = new Date(2026, 11, 24, 23, 0);

describe('plan labels', () => {
  it('stays open until its day is over', () => {
    expect(closedLabel(plan({}), now)).toBeNull();
    expect(closedLabel(plan({ date: '2026-12-23' }), now)).toBe('Finalizado');
    expect(closedLabel(plan({ status: 'CANCELLED' as Plan['status'], date: '2026-12-30' }), now)).toBe('Cancelado');
  });

  it('says how many spots are left', () => {
    expect(spotsLabel(plan({}))).toBe('Quedan 3 cupos');
    expect(spotsLabel(plan({ participantsCount: 3 }))).toBe('Queda 1 cupo');
    expect(spotsLabel(plan({ participantsCount: 6 }))).toBe('Sin cupos');
    expect(spotsLabel(plan({ maxParticipants: null }))).toBe('Sin límite de cupos');
  });
});
