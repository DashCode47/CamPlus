import { supabase } from '../../../../lib/supabase';
import { Either, left, right } from '../../../../core/utils/either';
import { Failure, ServerFailure } from '../../../../core/errors/failure';
import { sortFeaturedFirst } from '../../../../core/utils/monetization';
import { JobPosting } from '../../domain/entities/job.entity';
import { GetJobsParams, IJobRepository } from '../../domain/repositories/job.repository';
import { countByType, JobCounts } from '../../domain/job-counts';
import { JobMapper } from '../mappers/job.mapper';
import { JobPostingRow } from '../models/job.model';

/** Filter for what the student typed, or null when there is nothing to look for. */
const searchFilter = (search?: string): string | null => {
  const term = search?.replace(/[%,()]/g, ' ').trim();
  return term ? `title.ilike.%${term}%,company.ilike.%${term}%,description.ilike.%${term}%` : null;
};

/** RLS hides the rest from students, but an administrator can read every offer. */
const notExpired = () => `expires_at.is.null,expires_at.gt.${new Date().toISOString()}`;

export class JobRepositoryImpl implements IJobRepository {
  async getJobs(params?: GetJobsParams): Promise<Either<Failure, JobPosting[]>> {
    try {
      let query = supabase
        .from('job_postings')
        .select('*')
        .eq('is_active', true)
        .or(notExpired())
        .order('created_at', { ascending: false })
        .limit(100);

      if (params?.jobType) {
        query = query.eq('job_type', params.jobType);
      }
      const filter = searchFilter(params?.search);
      if (filter) {
        query = query.or(filter);
      }

      const { data, error } = await query;
      if (error) return left(new ServerFailure(error.message));

      const jobs = ((data as unknown as JobPostingRow[]) || []).map(JobMapper.toEntity);
      return right(sortFeaturedFirst(jobs));
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }

  async getCounts(search?: string): Promise<Either<Failure, JobCounts>> {
    try {
      let query = supabase.from('job_postings').select('job_type').eq('is_active', true).or(notExpired()).limit(1000);
      const filter = searchFilter(search);
      if (filter) {
        query = query.or(filter);
      }
      const { data, error } = await query;
      if (error) return left(new ServerFailure(error.message));
      return right(countByType(((data as unknown as { job_type: string }[]) || []).map(row => row.job_type)));
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }
}
