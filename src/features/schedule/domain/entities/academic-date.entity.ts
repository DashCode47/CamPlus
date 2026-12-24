export type AcademicDateKind = 'HOLIDAY' | 'BREAK' | 'CLASSES' | 'TERM' | 'GRADES' | 'ENROLLMENT' | 'GRADUATION';

/** A date of the university's academic calendar. Days are 'YYYY-MM-DD', both included. */
export interface AcademicDate {
  id: string;
  title: string;
  kind: AcademicDateKind;
  startsOn: string;
  endsOn: string;
  /** "SI-2027" */
  period: string;
}
