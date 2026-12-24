export type JobType = 'INTERNSHIP' | 'PART_TIME' | 'FULL_TIME' | 'FREELANCE';
export type JobModality = 'ONSITE' | 'REMOTE' | 'HYBRID';

export interface JobPosting {
  id: string;
  title: string;
  company: string;
  companyLogo?: string | null;
  description: string;
  jobType: JobType;
  modality: JobModality;
  location?: string | null;
  salary?: string | null;
  careers: string[];
  applyUrl?: string | null;
  contactEmail?: string | null;
  /** Paid highlight: companies pay extra to appear first. */
  isFeatured: boolean;
  expiresAt?: string | null;
  /** Website it was brought from. Its modality is unknown, so don't show it. */
  sourceName?: string | null;
  createdAt: string;
}

export const JOB_TYPE_LABELS: Record<JobType, string> = {
  INTERNSHIP: 'Pasantía',
  PART_TIME: 'Medio tiempo',
  FULL_TIME: 'Tiempo completo',
  FREELANCE: 'Freelance',
};

export const JOB_MODALITY_LABELS: Record<JobModality, string> = {
  ONSITE: 'Presencial',
  REMOTE: 'Remoto',
  HYBRID: 'Híbrido',
};
