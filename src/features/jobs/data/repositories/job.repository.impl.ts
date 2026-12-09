import { supabase } from '../../../../lib/supabase';
import { Either, left, right } from '../../../../core/utils/either';
import { Failure, ServerFailure } from '../../../../core/errors/failure';
import { sortFeaturedFirst } from '../../../../core/utils/monetization';
import { JobPosting } from '../../domain/entities/job.entity';
import { GetJobsParams, IJobRepository } from '../../domain/repositories/job.repository';
import { JobMapper } from '../mappers/job.mapper';
import { JobPostingRow } from '../models/job.model';

export class JobRepositoryImpl implements IJobRepository {
  async getJobs(params?: GetJobsParams): Promise<Either<Failure, JobPosting[]>> {
    try {
      // RLS already limits results to active, non-expired postings.
      let query = supabase
        .from('job_postings')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (params?.jobType) {
        query = query.eq('job_type', params.jobType);
      }
      if (params?.search) {
        const term = params.search.replace(/[%,()]/g, ' ').trim();
        if (term) {
          query = query.or(`title.ilike.%${term}%,company.ilike.%${term}%,description.ilike.%${term}%`);
        }
      }

      const { data, error } = await query;
      if (error) return left(new ServerFailure(error.message));

      const jobs = ((data as unknown as JobPostingRow[]) || []).map(JobMapper.toEntity);
      return right(sortFeaturedFirst(jobs));
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }
}
