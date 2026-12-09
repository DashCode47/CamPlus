import { create } from 'zustand';
import { JobPosting } from '../../domain/entities/job.entity';
import { GetJobsParams } from '../../domain/repositories/job.repository';
import { JobRepositoryImpl } from '../../data/repositories/job.repository.impl';

const repository = new JobRepositoryImpl();

interface JobState {
  jobs: JobPosting[];
  isLoading: boolean;
  error: string | null;
  fetchJobs: (params?: GetJobsParams) => Promise<void>;
}

export const useJobStore = create<JobState>(set => ({
  jobs: [],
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
}));
