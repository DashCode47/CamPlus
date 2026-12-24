import { Confession } from '../domain/entities/confession.entity';

/** How many confessions the home carousel shows. */
export const MAX_HIGHLIGHTS = 5;
/** Only recent ones compete on likes, so the carousel changes from day to day. */
const RECENT_DAYS = 3;

/**
 * Most liked recent confessions, picked from the feed already loaded:
 * liked ones from the last few days first, then the newest to fill the row.
 */
export const pickHighlights = (feed: Confession[], now: Date = new Date()): Confession[] => {
  const cutoff = now.getTime() - RECENT_DAYS * 24 * 60 * 60 * 1000;
  const top = feed
    .filter(c => c.likeCount > 0 && new Date(c.createdAt).getTime() >= cutoff)
    .sort((a, b) => b.likeCount - a.likeCount)
    .slice(0, MAX_HIGHLIGHTS);
  const rest = feed.filter(c => !top.includes(c)).slice(0, MAX_HIGHLIGHTS - top.length);
  return [...top, ...rest];
};
