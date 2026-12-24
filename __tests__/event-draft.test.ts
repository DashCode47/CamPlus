import { uuid } from '../src/core/utils/uuid';
import { EventDraft, eventProblems, moveStart, suggestedStart } from '../src/features/events/presentation/utils/event-draft';

const now = new Date(2026, 11, 31, 20, 0);
const full: EventDraft = { title: 'Feria', description: 'Libros', location: 'Biblioteca', start: new Date(2027, 0, 5, 10), end: new Date(2027, 0, 5, 12) };

describe('event draft', () => {
  it('accepts a complete event and names everything that is missing', () => {
    expect(eventProblems(full, null, now)).toEqual({});
    expect(eventProblems({ ...full, end: null }, null, now)).toEqual({});
    expect(Object.keys(eventProblems({ title: ' ', description: '', location: '', start: null, end: null }, null, now)).sort())
      .toEqual(['description', 'location', 'start', 'title']);
    expect(eventProblems({ ...full, end: full.start }, null, now).end).toBeTruthy();
  });

  it('refuses a past start, unless it is the one the event already had', () => {
    const past = new Date(2026, 11, 30, 9);
    expect(eventProblems({ ...full, start: past }, null, now).start).toBeTruthy();
    expect(eventProblems({ ...full, start: past }, new Date(past), now)).toEqual({});
  });

  it('keeps the length of the event when its start moves', () => {
    const moved = moveStart(full, new Date(2027, 0, 8, 15));
    expect(moved.end).toEqual(new Date(2027, 0, 8, 17));
    expect(moveStart({ ...full, end: null }, now).end).toBeNull();
  });

  it('starts the pickers tomorrow, also across the year', () => {
    expect(suggestedStart(now)).toEqual(new Date(2027, 0, 1, 18));
  });

  it('makes valid and different ids', () => {
    const ids = Array.from({ length: 50 }, uuid);
    ids.forEach(id => expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/));
    expect(new Set(ids).size).toBe(50);
  });
});
