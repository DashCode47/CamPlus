import { Either } from '../../../../core/utils/either';
import { Failure } from '../../../../core/errors/failure';
import { JobPosting, JobType } from '../entities/job.entity';

export interface GetJobsParams {
  jobType?: JobType;
  search?: string;
}

export interface IJobRepository {
  getJobs(params?: GetJobsParams): Promise<Either<Failure, JobPosting[]>>;
}
