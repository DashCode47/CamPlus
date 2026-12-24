import { Either } from '../../../../core/utils/either';
import { Failure } from '../../../../core/errors/failure';
import { JobPosting, JobType } from '../entities/job.entity';
import { JobCounts } from '../job-counts';

export interface GetJobsParams {
  jobType?: JobType;
  search?: string;
}

export interface IJobRepository {
  getJobs(params?: GetJobsParams): Promise<Either<Failure, JobPosting[]>>;
  /** Offers of each type, among those that match the search. */
  getCounts(search?: string): Promise<Either<Failure, JobCounts>>;
}
