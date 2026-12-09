import { supabase } from '../../../../lib/supabase';
import { Either, left, right } from '../../../../core/utils/either';
import { Failure, ServerFailure } from '../../../../core/errors/failure';
import { Confession, ReportReason } from '../../domain/entities/confession.entity';
import { IConfessionRepository } from '../../domain/repositories/confession.repository';

interface FeedRow {
  id: string;
  content: string;
  like_count: number;
  created_at: string;
  liked_by_me: boolean;
  is_mine: boolean;
}

const toEntity = (row: FeedRow): Confession => ({
  id: row.id,
  content: row.content,
  likeCount: row.like_count,
  createdAt: row.created_at,
  likedByMe: row.liked_by_me,
  isMine: row.is_mine,
});

/**
 * Everything goes through database functions: the app never reads the
 * confessions table directly, so the author stays anonymous.
 */
export class ConfessionRepositoryImpl implements IConfessionRepository {
  async getFeed(before?: string): Promise<Either<Failure, Confession[]>> {
    try {
      const { data, error } = await supabase.rpc('get_confession_feed', { p_limit: 30, p_before: before ?? null });
      if (error) {return left(new ServerFailure(error.message));}
      return right(((data as FeedRow[]) || []).map(toEntity));
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }

  async post(content: string): Promise<Either<Failure, string>> {
    try {
      const { data, error } = await supabase.rpc('post_confession', { p_content: content });
      if (error) {return left(new ServerFailure(error.message));}
      return right(data as string);
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }

  async toggleLike(id: string): Promise<Either<Failure, { liked: boolean; likeCount: number }>> {
    try {
      const { data, error } = await supabase.rpc('toggle_confession_like', { p_id: id });
      if (error) {return left(new ServerFailure(error.message));}
      const row = (data as Array<{ liked: boolean; like_count: number }>)[0];
      return right({ liked: row.liked, likeCount: row.like_count });
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }

  async report(id: string, reason: ReportReason): Promise<Either<Failure, boolean>> {
    try {
      const { data, error } = await supabase.rpc('report_confession', { p_id: id, p_reason: reason });
      if (error) {return left(new ServerFailure(error.message));}
      return right(Boolean(data));
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }

  async remove(id: string): Promise<Either<Failure, void>> {
    try {
      const { error } = await supabase.rpc('delete_my_confession', { p_id: id });
      if (error) {return left(new ServerFailure(error.message));}
      return right(undefined);
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }
}
