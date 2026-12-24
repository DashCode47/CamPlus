import { create } from 'zustand';
import { JobPosting } from '../../domain/entities/job.entity';
import { GetJobsParams } from '../../domain/repositories/job.repository';
import { JobCounts } from '../../domain/job-counts';
import { JobRepositoryImpl } from '../../data/repositories/job.repository.impl';

const repository = new JobRepositoryImpl();
/** Only the answer to the latest search counts. */
let lastCount = 0;

interface JobState {
  jobs: JobPosting[];
  /** Null until known: the filters then show no number. */
  counts: JobCounts | null;
  isLoading: boolean;
  error: string | null;
  fetchJobs: (params?: GetJobsParams) => Promise<void>;
  fetchCounts: (search?: string) => Promise<void>;
}

export const useJobStore = create<JobState>(set => ({
  jobs: [],
  counts: null,
  isLoading: false,
  error: null,

  fetchJobs: async params => {
    set({ isLoading: true, error: null });
    const result = await repository.getJobs(params);
    result.fold(
      failure => set({ error: failure.message, isLoading: false }),
      jobs => set({ jobs, isLoading: false }),
    );
  },

  fetchCounts: async search => {
    const request = ++lastCount;
    const result = await repository.getCounts(search);
    if (request !== lastCount) {return;}
    result.fold(
      // Better no number than a wrong one.
      () => set({ counts: null }),
      counts => set({ counts }),
    );
  },
}));
