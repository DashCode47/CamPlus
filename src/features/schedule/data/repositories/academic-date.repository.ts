import { supabase } from '../../../../lib/supabase';
import { Either, left, right } from '../../../../core/utils/either';
import { Failure, ServerFailure } from '../../../../core/errors/failure';
import { AcademicDate } from '../../domain/entities/academic-date.entity';

/** Dates that have not ended by `today` ('YYYY-MM-DD'). The admin panel edits them. */
export const getAcademicDates = async (today: string): Promise<Either<Failure, AcademicDate[]>> => {
  try {
    const { data, error } = await supabase
      .from('academic_dates')
      .select('id, title, kind, starts_on, ends_on, period')
      .gte('ends_on', today)
      .order('starts_on', { ascending: true })
      .order('ends_on', { ascending: true });
    if (error) {return left(new ServerFailure(error.message));}
    return right(
      (data ?? []).map(row => ({
        id: row.id,
        title: row.title,
        kind: row.kind,
        startsOn: row.starts_on,
        endsOn: row.ends_on,
        period: row.period,
      })),
    );
  } catch (error: any) {
    return left(new ServerFailure(error.message));
  }
};
