import { valley } from '../../../config/colors';
import { JobType } from './entities/job.entity';

/** Paper of the flyer for each kind of job. */
export const JOB_LOOKS: Record<JobType, { color: string; ink: string }> = {
  INTERNSHIP: { color: valley.maiz, ink: valley.noche },
  PART_TIME: { color: valley.cielo, ink: valley.noche },
  FULL_TIME: { color: valley.selva, ink: '#FFFFFF' },
  FREELANCE: { color: '#FFA9C6', ink: valley.noche },
};
