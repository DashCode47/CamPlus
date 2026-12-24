import { create } from 'zustand';
import { ClassSession, ClassSessionInput } from '../../domain/entities/class-session.entity';
import { ScheduleRepositoryImpl } from '../../data/repositories/schedule.repository.impl';
import { syncClassReminders } from '../../utils/class-reminders';
import { productAnalytics } from '../../../../services/product-analytics';

const repository = new ScheduleRepositoryImpl();

interface ScheduleState {
  classes: ClassSession[];
  isLoading: boolean;
  hasLoaded: boolean;
  error: string | null;
  fetchSchedule: () => Promise<void>;
  /** Returns an error message, or null on success. */
  saveClass: (input: ClassSessionInput, id?: string) => Promise<string | null>;
  removeClass: (id: string) => Promise<string | null>;
  /** Clears the schedule and its reminders (on logout). */
  reset: () => void;
}

export const useScheduleStore = create<ScheduleState>((set, get) => ({
  classes: [],
  isLoading: false,
  hasLoaded: false,
  error: null,

  fetchSchedule: async () => {
    set({ isLoading: true, error: null });
    const result = await repository.getMySchedule();
    result.fold(
      failure => set({ error: failure.message, isLoading: false, hasLoaded: true }),
      classes => {
        set({ classes, isLoading: false, hasLoaded: true });
        syncClassReminders(classes);
        productAnalytics.setHasSchedule(classes.length > 0);
      },
    );
  },

  saveClass: async (input, id) => {
    const result = id ? await repository.updateClass(id, input) : await repository.addClass(input);
    return result.fold(
      failure => failure.message,
      saved => {
        const others = get().classes.filter(c => c.id !== saved.id);
        const classes = [...others, saved];
        set({ classes });
        syncClassReminders(classes, { ask: true });
        if (!id) {
          productAnalytics.track('class_added', { total_classes: classes.length });
          productAnalytics.setHasSchedule(true);
        }
        return null;
      },
    );
  },

  removeClass: async id => {
    const result = await repository.deleteClass(id);
    return result.fold(
      failure => failure.message,
      () => {
        const classes = get().classes.filter(c => c.id !== id);
        set({ classes });
        syncClassReminders(classes);
        return null;
      },
    );
  },

  reset: () => {
    set({ classes: [], hasLoaded: false, error: null });
    syncClassReminders([]);
  },
}));
