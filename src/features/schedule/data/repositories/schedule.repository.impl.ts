import { supabase } from '../../../../lib/supabase';
import { Either, left, right } from '../../../../core/utils/either';
import { Failure, ServerFailure } from '../../../../core/errors/failure';
import { ClassSession, ClassSessionInput } from '../../domain/entities/class-session.entity';
import { IScheduleRepository } from '../../domain/repositories/schedule.repository';
import { ClassSessionMapper } from '../mappers/class-session.mapper';
import { ClassScheduleRow } from '../models/class-session.model';

const TABLE = 'class_schedule';

export class ScheduleRepositoryImpl implements IScheduleRepository {
  async getMySchedule(): Promise<Either<Failure, ClassSession[]>> {
    try {
      // RLS returns only the signed-in student's classes.
      const { data, error } = await supabase
        .from(TABLE)
        .select('*')
        .order('day_of_week', { ascending: true })
        .order('start_time', { ascending: true });
      if (error) {return left(new ServerFailure(error.message));}
      return right(((data as ClassScheduleRow[]) || []).map(ClassSessionMapper.toEntity));
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }

  async addClass(input: ClassSessionInput): Promise<Either<Failure, ClassSession>> {
    try {
      const { data, error } = await supabase
        .from(TABLE)
        .insert(ClassSessionMapper.toRow(input))
        .select('*')
        .single();
      if (error) {return left(new ServerFailure(error.message));}
      return right(ClassSessionMapper.toEntity(data as ClassScheduleRow));
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }

  async updateClass(id: string, input: ClassSessionInput): Promise<Either<Failure, ClassSession>> {
    try {
      const { data, error } = await supabase
        .from(TABLE)
        .update(ClassSessionMapper.toRow(input))
        .eq('id', id)
        .select('*')
        .single();
      if (error) {return left(new ServerFailure(error.message));}
      return right(ClassSessionMapper.toEntity(data as ClassScheduleRow));
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }

  async deleteClass(id: string): Promise<Either<Failure, void>> {
    try {
      const { error } = await supabase.from(TABLE).delete().eq('id', id);
      if (error) {return left(new ServerFailure(error.message));}
      return right(undefined);
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }
}
