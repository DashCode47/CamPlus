import { Either } from '../../../../core/utils/either';
import { Failure } from '../../../../core/errors/failure';
import { Confession, ReportReason } from '../entities/confession.entity';

export interface IConfessionRepository {
  getFeed(before?: string): Promise<Either<Failure, Confession[]>>;
  post(content: string): Promise<Either<Failure, string>>;
  toggleLike(id: string): Promise<Either<Failure, { liked: boolean; likeCount: number }>>;
  /** Resolves to true when this report hid the confession. */
  report(id: string, reason: ReportReason): Promise<Either<Failure, boolean>>;
  remove(id: string): Promise<Either<Failure, void>>;
}
