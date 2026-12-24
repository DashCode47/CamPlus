import { JobModality, JobPosting, JobType } from '../../domain/entities/job.entity';
import { JobPostingRow } from '../models/job.model';

export class JobMapper {
  static toEntity(row: JobPostingRow): JobPosting {
    return {
      id: row.id,
      title: row.title,
      company: row.company,
      companyLogo: row.company_logo,
      description: row.description,
      jobType: (row.job_type as JobType) || 'INTERNSHIP',
      modality: (row.modality as JobModality) || 'ONSITE',
      location: row.location,
      salary: row.salary,
      careers: row.careers ?? [],
      applyUrl: row.apply_url,
      contactEmail: row.contact_email,
      isFeatured: !!row.is_featured,
      expiresAt: row.expires_at,
      sourceName: row.source_name ?? null,
      createdAt: row.created_at,
    };
  }
}
