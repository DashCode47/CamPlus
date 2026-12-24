import { JobType } from './entities/job.entity';

/** How many offers there are of each type, and in total. */
export type JobCounts = Record<JobType, number> & { total: number };

export const countByType = (types: string[]): JobCounts => {
  const counts: JobCounts = { INTERNSHIP: 0, PART_TIME: 0, FULL_TIME: 0, FREELANCE: 0, total: types.length };
  types.forEach(type => {
    if (type in counts && type !== 'total') {counts[type as JobType] += 1;}
  });
  return counts;
};
