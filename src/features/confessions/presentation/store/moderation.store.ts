import { create } from 'zustand';
import {
  ModerationAction,
  ModerationStatus,
  ReportedConfession,
} from '../../domain/entities/confession.entity';
import { ModerationRepository } from '../../data/repositories/moderation.repository';
import { productAnalytics } from '../../../../services/product-analytics';

const repository = new ModerationRepository();

interface ModerationState {
  isModerator: boolean;
  pendingCount: number;
  items: ReportedConfession[];
  status: ModerationStatus;
  isLoading: boolean;
  error: string | null;
  /** Checks the role and, for moderators, how many reports are waiting. */
  checkModerator: () => Promise<void>;
  fetchQueue: (status?: ModerationStatus) => Promise<void>;
  /** Returns an error message, or null on success. */
  moderate: (id: string, action: ModerationAction) => Promise<string | null>;
  reset: () => void;
}

export const useModerationStore = create<ModerationState>((set, get) => ({
  isModerator: false,
  pendingCount: 0,
  items: [],
  status: 'PENDING',
  isLoading: false,
  error: null,

  checkModerator: async () => {
    const isModerator = await repository.isModerator();
    set({ isModerator });
    if (!isModerator) {return;}
    const result = await repository.getQueue('PENDING');
    result.fold(
      () => {},
      items => set({ pendingCount: items.length }),
    );
  },

  fetchQueue: async status => {
    const next = status ?? get().status;
    // The other tab's confessions must not show under this one while it loads.
    set({ status: next, isLoading: true, error: null, ...(next === get().status ? {} : { items: [] }) });
    const result = await repository.getQueue(next);
    // They switched tabs meanwhile: this answer belongs to the other one.
    if (get().status !== next) {return;}
    result.fold(
      failure => set({ isLoading: false, error: failure.message }),
      items =>
        set({
          isLoading: false,
          items,
          ...(next === 'PENDING' ? { pendingCount: items.length } : {}),
        }),
    );
  },

  moderate: async (id, action) => {
    const result = await repository.moderate(id, action);
    return result.fold(
      failure => failure.message,
      () => {
        productAnalytics.track('confession_moderated', { action: action.toLowerCase() });
        // Only pending items can be moderated, so one fewer is waiting
        // (even if the moderator switched tabs while this was in flight).
        set({
          items: get().items.filter(item => item.id !== id),
          pendingCount: Math.max(0, get().pendingCount - 1),
        });
        return null;
      },
    );
  },

  reset: () => set({ isModerator: false, pendingCount: 0, items: [], status: 'PENDING', isLoading: false, error: null }),
}));
