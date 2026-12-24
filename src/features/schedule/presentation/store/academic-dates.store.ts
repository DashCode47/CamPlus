import { create } from 'zustand';
import { AcademicDate } from '../../domain/entities/academic-date.entity';
import { getAcademicDates } from '../../data/repositories/academic-date.repository';
import { dayKey } from '../../utils/academic-dates';

interface AcademicDatesState {
  dates: AcademicDate[];
  isLoading: boolean;
  hasLoaded: boolean;
  failed: boolean;
  fetchDates: () => Promise<void>;
}

/** Same for every student, so it is not cleared on logout. */
export const useAcademicDatesStore = create<AcademicDatesState>(set => ({
  dates: [],
  isLoading: false,
  hasLoaded: false,
  failed: false,
  fetchDates: async () => {
    set({ isLoading: true });
    const result = await getAcademicDates(dayKey(new Date()));
    result.fold(
      () => set({ isLoading: false, hasLoaded: true, failed: true }),
      dates => set({ dates, isLoading: false, hasLoaded: true, failed: false }),
    );
  },
}));
