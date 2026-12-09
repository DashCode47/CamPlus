import { supabase } from '../../../../lib/supabase';
import { Either, left, right } from '../../../../core/utils/either';
import { Failure, ServerFailure } from '../../../../core/errors/failure';
import {
  ModerationAction,
  ModerationStatus,
  ReportedConfession,
} from '../../domain/entities/confession.entity';

interface QueueRow {
  id: string;
  content: string;
  like_count: number;
  report_count: number;
  hidden: boolean;
  review_action: ModerationAction | null;
  reviewed_at: string | null;
  created_at: string;
  last_reported_at: string | null;
  reasons: ReportedConfession['reasons'] | null;
}

/** Moderators see content and reasons, never the author. */
export class ModerationRepository {
  async isModerator(): Promise<boolean> {
    const { data, error } = await supabase.rpc('is_moderator');
    return !error && data === true;
  }

  async getQueue(status: ModerationStatus): Promise<Either<Failure, ReportedConfession[]>> {
    try {
      const { data, error } = await supabase.rpc('get_moderation_queue', { p_status: status });
      if (error) {return left(new ServerFailure(error.message));}
      return right(
        ((data as QueueRow[]) || []).map(row => ({
          id: row.id,
          content: row.content,
          likeCount: row.like_count,
          reportCount: row.report_count,
          hidden: row.hidden,
          reviewAction: row.review_action,
          reviewedAt: row.reviewed_at,
          createdAt: row.created_at,
          lastReportedAt: row.last_reported_at,
          reasons: row.reasons ?? {},
        })),
      );
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }

  async moderate(id: string, action: ModerationAction): Promise<Either<Failure, void>> {
    try {
      const { error } = await supabase.rpc('moderate_confession', { p_id: id, p_action: action });
      if (error) {return left(new ServerFailure(error.message));}
      return right(undefined);
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }
}
