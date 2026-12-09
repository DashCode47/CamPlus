export interface Banner {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  isActive: boolean;
  createdAt: string;
  /** Paying sponsor shown as "Patrocinado por ...". */
  sponsorName?: string | null;
  /** Opened when the banner is tapped (sponsor site, WhatsApp, form...). */
  linkUrl?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  priority: number;
}
