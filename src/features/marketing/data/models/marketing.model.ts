export interface BannerRow {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  image_url?: string;
  isActive: boolean;
  is_active?: boolean;
  createdAt: string;
  created_at?: string;
  sponsorName?: string | null;
  linkUrl?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  priority?: number | null;
}
