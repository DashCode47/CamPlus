import { Either } from '../../../../core/utils/either';
import { Failure } from '../../../../core/errors/failure';
import { ClassSession, ClassSessionInput } from '../entities/class-session.entity';

export interface IScheduleRepository {
  getMySchedule(): Promise<Either<Failure, ClassSession[]>>;
  addClass(input: ClassSessionInput): Promise<Either<Failure, ClassSession>>;
  updateClass(id: string, input: ClassSessionInput): Promise<Either<Failure, ClassSession>>;
  deleteClass(id: string): Promise<Either<Failure, void>>;
}
