import { supabase } from '../../../../lib/supabase';
import { Either, left, right } from '../../../../core/utils/either';
import { Failure, ServerFailure } from '../../../../core/errors/failure';
import { Banner } from '../../domain/entities/banner.entity';
import { IBannerRepository } from '../../domain/repositories/banner.repository';
import { BannerMapper } from '../mappers/banner.mapper';
import { BannerRow } from '../models/marketing.model';

/** A sponsor banner is shown only inside its paid campaign window. */
const isWithinCampaign = (banner: Banner, now = Date.now()) =>
  (!banner.startsAt || new Date(banner.startsAt).getTime() <= now) &&
  (!banner.endsAt || new Date(banner.endsAt).getTime() > now);

export class BannerRepositoryImpl implements IBannerRepository {
  async getActiveBanners(): Promise<Either<Failure, Banner[]>> {
    try {
      const { data, error } = await supabase
        .from('banner')
        .select('*')
        .eq('isActive', true)
        .order('createdAt', { ascending: false });

      if (error) return left(new ServerFailure(error.message));
      const banners = (data as unknown as BannerRow[] || [])
        .map(BannerMapper.toEntity)
        .filter(b => isWithinCampaign(b))
        .sort((a, b) => b.priority - a.priority); // stable: keeps newest-first within a priority
      return right(banners);
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }

  async getAllBanners(): Promise<Either<Failure, Banner[]>> {
    try {
      const { data, error } = await supabase
        .from('banner')
        .select('*')
        .order('createdAt', { ascending: false });

      if (error) return left(new ServerFailure(error.message));
      return right((data as unknown as BannerRow[] || []).map(BannerMapper.toEntity));
    } catch (error: any) {
      return left(new ServerFailure(error.message));
    }
  }
}
