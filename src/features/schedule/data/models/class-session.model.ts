export interface ClassScheduleRow {
  id: string;
  user_id: string;
  subject: string;
  day_of_week: number;
  start_time: string; // "HH:MM:SS"
  end_time: string;
  classroom: string | null;
  teacher: string | null;
  color: string | null;
  created_at: string;
  updated_at: string;
}
