import type { ProfileConfidenceStatus } from '../academic-schemes/types';

export type RoundingPolicy = 'none' | 'nearest_integer' | 'ceil_integer' | 'two_decimals';

export type BoundaryPolicy = 'lower_inclusive' | 'both_inclusive_closed_top';

export type GradeScaleMode = 'none' | 'verified' | 'provisional';

export interface GradeScaleEntry {
  label: string;
  description: string;
  minimumScore: number;
  maximumScore: number;
  gradePoint: number;
  isPassing: boolean;
}

export interface GradeProfile {
  gradeProfileId: string;
  profileName: string;
  version: string;
  mode: GradeScaleMode;
  status: ProfileConfidenceStatus;
  effectiveAcademicYear: string;
  roundingPolicy: RoundingPolicy;
  boundaryPolicy: BoundaryPolicy;
  grades: GradeScaleEntry[];
  sourceNote: string;
}

export interface ManualGradeEntry {
  courseId: string;
  mode: 'from_score' | 'manual_grade_point';
  gradePoint: number | null;
  letterLabel?: string;
}
