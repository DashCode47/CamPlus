import { create } from 'zustand';
import { Confession, ReportReason } from '../../domain/entities/confession.entity';
import { ConfessionRepositoryImpl } from '../../data/repositories/confession.repository.impl';
import { productAnalytics } from '../../../../services/product-analytics';
import { notifyPush } from '../../../../services/notificationService';

/** Why the server refused a confession, without sending its text. */
const blockReason = (message: string) => {
  const m = message.toLowerCase();
  if (m.includes('ofensivo')) {return 'offensive';}
  if (m.includes('amenazas')) {return 'threat';}
  if (m.includes('teléfono') || m.includes('cédula')) {return 'phone';}
  if (m.includes('correo')) {return 'email';}
  if (m.includes('límite')) {return 'daily_limit';}
  if (m.includes('moderación')) {return 'strikes';}
  return 'other';
};

const repository = new ConfessionRepositoryImpl();

interface ConfessionState {
  confessions: Confession[];
  isLoading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  error: string | null;
  fetchFeed: () => Promise<void>;
  loadMore: () => Promise<void>;
  /** Each action returns an error message, or null on success. */
  post: (content: string) => Promise<string | null>;
  toggleLike: (id: string) => Promise<string | null>;
  report: (id: string, reason: ReportReason) => Promise<string | null>;
  remove: (id: string) => Promise<string | null>;
  reset: () => void;
}

export const useConfessionStore = create<ConfessionState>((set, get) => ({
  confessions: [],
  isLoading: false,
  isLoadingMore: false,
  hasMore: true,
  error: null,

  fetchFeed: async () => {
    set({ isLoading: true, error: null });
    const result = await repository.getFeed();
    result.fold(
      failure => set({ isLoading: false, error: failure.message }),
      confessions => set({ isLoading: false, confessions, hasMore: confessions.length >= 30 }),
    );
  },

  loadMore: async () => {
    const { confessions, isLoadingMore, hasMore } = get();
    if (isLoadingMore || !hasMore || !confessions.length) {return;}
    set({ isLoadingMore: true });
    const result = await repository.getFeed(confessions[confessions.length - 1].createdAt);
    result.fold(
      () => set({ isLoadingMore: false }),
      more => set({ isLoadingMore: false, confessions: [...confessions, ...more], hasMore: more.length >= 30 }),
    );
  },

  post: async content => {
    const result = await repository.post(content);
    return result.fold(
      failure => {
        productAnalytics.track('confession_blocked', { reason: blockReason(failure.message) });
        return failure.message;
      },
      () => {
        productAnalytics.track('confession_posted', { length: content.trim().length });
        get().fetchFeed();
        return null;
      },
    );
  },

  toggleLike: async id => {
    // Optimistic: flip now, reconcile with the server's count.
    const flip = (c: Confession) =>
      c.id === id ? { ...c, likedByMe: !c.likedByMe, likeCount: c.likeCount + (c.likedByMe ? -1 : 1) } : c;
    set({ confessions: get().confessions.map(flip) });
    const result = await repository.toggleLike(id);
    return result.fold(
      failure => {
        set({ confessions: get().confessions.map(flip) }); // undo
        return failure.message;
      },
      ({ liked, likeCount }) => {
        if (liked) {productAnalytics.track('confession_liked');}
        set({ confessions: get().confessions.map(c => (c.id === id ? { ...c, likedByMe: liked, likeCount } : c)) });
        return null;
      },
    );
  },

  report: async (id, reason) => {
    const result = await repository.report(id, reason);
    return result.fold(
      failure => failure.message,
      () => {
        productAnalytics.track('confession_reported', { reason });
        // Moderators get a push (at most one every 15 min, never the author's identity).
        notifyPush({ type: 'confession_reported' });
        // Whoever reports stops seeing it right away.
        set({ confessions: get().confessions.filter(c => c.id !== id) });
        return null;
      },
    );
  },

  remove: async id => {
    const result = await repository.remove(id);
    return result.fold(
      failure => failure.message,
      () => {
        set({ confessions: get().confessions.filter(c => c.id !== id) });
        return null;
      },
    );
  },

  reset: () => set({ confessions: [], isLoading: false, isLoadingMore: false, hasMore: true, error: null }),
}));
