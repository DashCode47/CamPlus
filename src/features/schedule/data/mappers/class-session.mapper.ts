import { CLASS_COLORS, ClassSession, ClassSessionInput, DayOfWeek } from '../../domain/entities/class-session.entity';
import { ClassScheduleRow } from '../models/class-session.model';

const toHHMM = (value: string) => value.slice(0, 5);

export class ClassSessionMapper {
  static toEntity(row: ClassScheduleRow): ClassSession {
    return {
      id: row.id,
      subject: row.subject,
      dayOfWeek: row.day_of_week as DayOfWeek,
      startTime: toHHMM(row.start_time),
      endTime: toHHMM(row.end_time),
      classroom: row.classroom,
      teacher: row.teacher,
      color: row.color ?? CLASS_COLORS[0],
    };
  }

  static toRow(input: ClassSessionInput) {
    return {
      subject: input.subject.trim(),
      day_of_week: input.dayOfWeek,
      start_time: input.startTime,
      end_time: input.endTime,
      classroom: input.classroom?.trim() || null,
      teacher: input.teacher?.trim() || null,
      color: input.color,
    };
  }
}
