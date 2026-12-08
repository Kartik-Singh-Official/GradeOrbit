import type { CourseCreditType } from '../academic-schemes/types';

export type FailedCoursePolicy = 'include_zero_in_gpa' | 'exclude_until_cleared';

export type RepeatCoursePolicy =
  | 'latest_attempt_replaces'
  | 'best_attempt_replaces'
  | 'include_all_attempts';

export type GradeRecordStatus = 'completed' | 'projected' | 'incomplete';

export interface SemesterCourseGradeRecord {
  recordId: string;
  courseId?: string;
  courseCode: string;
  title: string;
  credits: number | null;
  creditType: CourseCreditType;
  status: GradeRecordStatus;
  gradePoint: number | null;
  letterLabel?: string;
  isPassing?: boolean;
  attemptGroupId?: string;
  attemptNumber?: number;
  source: 'marks_predictor' | 'manual' | 'imported';
}

export interface SemesterRecord {
  semesterRecordId: string;
  semesterId: string;
  label: string;
  academicYear: string;
  schemeVersion: string;
  status: GradeRecordStatus;
  courses: SemesterCourseGradeRecord[];
}
