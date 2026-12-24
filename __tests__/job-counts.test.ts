import { countByType } from '../src/features/jobs/domain/job-counts';

describe('job counts', () => {
  it('counts each type and the total', () => {
    expect(countByType(['INTERNSHIP', 'PART_TIME', 'INTERNSHIP'])).toEqual({
      INTERNSHIP: 2, PART_TIME: 1, FULL_TIME: 0, FREELANCE: 0, total: 3,
    });
  });

  it('keeps an unknown type in the total only', () => {
    expect(countByType(['OTHER'])).toEqual({ INTERNSHIP: 0, PART_TIME: 0, FULL_TIME: 0, FREELANCE: 0, total: 1 });
  });
});
