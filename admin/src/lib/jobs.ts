import { formatDate } from './format';

export type Job = {
  id: string;
  title: string;
  company: string;
  company_logo: string | null;
  description: string;
  job_type: string;
  modality: string;
  location: string | null;
  salary: string | null;
  careers: string[];
  apply_url: string | null;
  contact_email: string | null;
  is_featured: boolean;
  is_active: boolean;
  expires_at: string | null;
  created_at: string;
  source_name: string | null;
  source_url: string | null;
  needs_review: boolean;
};

export type JobView = 'REVIEW' | 'LIVE' | 'OFF';

// Same words and paper as the app: src/features/jobs/domain (job.entity.ts, job-look.ts).
const NIGHT = '#17153B';
const LOOKS: Record<string, { label: string; color: string; ink: string }> = {
  INTERNSHIP: { label: 'Pasantía', color: '#FFC629', ink: NIGHT },
  PART_TIME: { label: 'Medio tiempo', color: '#79C8F5', ink: NIGHT },
  FULL_TIME: { label: 'Tiempo completo', color: '#0B4A33', ink: '#FFFFFF' },
  FREELANCE: { label: 'Freelance', color: '#FFA9C6', ink: NIGHT },
};
export const jobLook = (type: string) => LOOKS[type] ?? LOOKS.FREELANCE;

const DAY = 86400000;
export const in30Days = () => new Date(Date.now() + 30 * DAY).toISOString();

const expired = (j: Job) => !!j.expires_at && new Date(j.expires_at).getTime() <= Date.now();

export const jobView = (j: Job): JobView => (j.needs_review ? 'REVIEW' : j.is_active && !expired(j) ? 'LIVE' : 'OFF');

/** When it closes, as the app says it. */
export function closing(expiresAt: string | null): { text: string; soon: boolean } | null {
  if (!expiresAt) return null;
  const days = Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / DAY));
  return { text: days === 0 ? 'Cierra hoy' : `Cierra en ${days} día${days === 1 ? '' : 's'}`, soon: days <= 7 };
}

export function jobStatus(j: Job): { text: string; tone: 'green' | 'amber' | 'gray' } {
  if (j.needs_review) return { text: 'Por aprobar', tone: 'amber' };
  if (!j.is_active) return { text: 'Apagada', tone: 'gray' };
  if (expired(j)) return { text: `Venció el ${formatDate(j.expires_at, false)}`, tone: 'gray' };
  const c = closing(j.expires_at);
  return c?.soon ? { text: c.text, tone: 'amber' } : { text: 'Publicada', tone: 'green' };
}

export const isWebLink = (url: string | null): url is string => /^https?:\/\//i.test(url ?? '');
