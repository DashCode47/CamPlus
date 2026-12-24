export interface JobPostingRow {
  id: string;
  title: string;
  company: string;
  company_logo: string | null;
  description: string;
  job_type: string;
  modality: string;
  location: string | null;
  salary: string | null;
  careers: string[] | null;
  apply_url: string | null;
  contact_email: string | null;
  is_featured: boolean | null;
  is_active: boolean;
  expires_at: string | null;
  source_name?: string | null;
  created_at: string;
}
