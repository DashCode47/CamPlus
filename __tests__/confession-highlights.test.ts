import { MAX_HIGHLIGHTS, pickHighlights } from '../src/features/confessions/utils/highlights';
import { Confession } from '../src/features/confessions/domain/entities/confession.entity';

const NOW = new Date('2026-12-10T12:00:00Z');
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3600 * 1000).toISOString();
const make = (id: string, likeCount: number, ageHours: number): Confession => ({
  id,
  content: id,
  likeCount,
  createdAt: hoursAgo(ageHours),
  likedByMe: false,
  isMine: false,
});

describe('pickHighlights', () => {
  it('puts the most liked recent ones first, then fills with the newest', () => {
    // Feed comes newest first.
    const feed = [make('new', 0, 1), make('liked2', 2, 5), make('liked9', 9, 30), make('old', 50, 24 * 5)];
    expect(pickHighlights(feed, NOW).map(c => c.id)).toEqual(['liked9', 'liked2', 'new', 'old']);
  });

  it('does not let an old confession win on likes', () => {
    const feed = [make('a', 1, 2), make('old', 100, 24 * 4)];
    expect(pickHighlights(feed, NOW)[0].id).toBe('a');
  });

  it('shows at most the limit, without repeats', () => {
    const feed = Array.from({ length: 12 }, (_, i) => make(`c${i}`, i % 3, i));
    const picked = pickHighlights(feed, NOW);
    expect(picked).toHaveLength(MAX_HIGHLIGHTS);
    expect(new Set(picked.map(c => c.id)).size).toBe(MAX_HIGHLIGHTS);
  });

  it('returns nothing for an empty feed', () => {
    expect(pickHighlights([], NOW)).toEqual([]);
  });
});
