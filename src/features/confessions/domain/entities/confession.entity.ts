export interface Confession {
  id: string;
  content: string;
  likeCount: number;
  createdAt: string;
  likedByMe: boolean;
  isMine: boolean;
}

export type ReportReason = 'ACOSO' | 'ODIO' | 'DATOS_PERSONALES' | 'SEXUAL' | 'MENORES' | 'SPAM' | 'OTRO';

export const REPORT_REASONS: Array<{ value: ReportReason; label: string }> = [
  { value: 'ACOSO', label: 'Acoso o burla a alguien' },
  { value: 'DATOS_PERSONALES', label: 'Expone datos de una persona' },
  { value: 'ODIO', label: 'Odio o discriminación' },
  { value: 'SEXUAL', label: 'Contenido sexual' },
  { value: 'MENORES', label: 'Abuso o explotación de menores' },
  { value: 'SPAM', label: 'Spam o publicidad' },
  { value: 'OTRO', label: 'Otro motivo' },
];

export const CONFESSION_MAX_LENGTH = 500;

export type ModerationStatus = 'PENDING' | 'REVIEWED';
export type ModerationAction = 'KEEP' | 'REMOVE';

export interface ReportedConfession {
  id: string;
  content: string;
  likeCount: number;
  reportCount: number;
  hidden: boolean;
  reviewAction: ModerationAction | null;
  reviewedAt: string | null;
  createdAt: string;
  lastReportedAt: string | null;
  /** Report count per reason, e.g. { SPAM: 2 }. */
  reasons: Partial<Record<ReportReason, number>>;
}

export const REASON_SHORT: Record<ReportReason, string> = {
  ACOSO: 'Acoso',
  DATOS_PERSONALES: 'Datos personales',
  ODIO: 'Odio',
  SEXUAL: 'Sexual',
  MENORES: 'Seguridad infantil',
  SPAM: 'Spam',
  OTRO: 'Otro',
};
