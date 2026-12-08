import type { GradeProfile } from '../../domain/grades/types';

export const GRADE_PROFILE_NONE_ID = 'grade-none';
export const GRADE_PROFILE_PROVISIONAL_10PT_ID = 'grade-provisional-10pt';
export const GRADE_PROFILE_CUSTOM_ID = 'grade-custom';

export const GRADE_PROFILES: GradeProfile[] = [
  {
    gradeProfileId: GRADE_PROFILE_NONE_ID,
    profileName: 'No Official Scale Configured (Marks & Manual GP Only)',
    version: '1.0.0',
    mode: 'none',
    status: 'needs_confirmation',
    effectiveAcademicYear: '2026-27',
    roundingPolicy: 'none',
    boundaryPolicy: 'lower_inclusive',
    grades: [],
    sourceNote:
      'No official SSAHE BE 2026 grade-boundary or grade-point table was supplied in the source documents. Weighted marks are shown without inventing letter grades; SGPA can use manually entered grade points.',
  },
  {
    gradeProfileId: GRADE_PROFILE_PROVISIONAL_10PT_ID,
    profileName: 'Provisional 10-Point Reference Scale (Unverified)',
    version: '1.0.0-provisional',
    mode: 'provisional',
    status: 'provisional',
    effectiveAcademicYear: '2026-27',
    roundingPolicy: 'none',
    boundaryPolicy: 'lower_inclusive',
    sourceNote:
      'PROVISIONAL DEMONSTRATION SCALE ONLY — NOT AN OFFICIAL SSAHE POLICY. Note that the supplied assessment presentation specifies Relative Grading, so actual cohort cutoffs may differ.',
    grades: [
      { label: 'O', description: 'Outstanding (Provisional)', minimumScore: 90, maximumScore: 100, gradePoint: 10, isPassing: true },
      { label: 'A+', description: 'Excellent (Provisional)', minimumScore: 80, maximumScore: 90, gradePoint: 9, isPassing: true },
      { label: 'A', description: 'Very Good (Provisional)', minimumScore: 70, maximumScore: 80, gradePoint: 8, isPassing: true },
      { label: 'B+', description: 'Good (Provisional)', minimumScore: 60, maximumScore: 70, gradePoint: 7, isPassing: true },
      { label: 'B', description: 'Above Average (Provisional)', minimumScore: 55, maximumScore: 60, gradePoint: 6, isPassing: true },
      { label: 'C', description: 'Average (Provisional)', minimumScore: 50, maximumScore: 55, gradePoint: 5, isPassing: true },
      { label: 'P', description: 'Pass (Provisional)', minimumScore: 40, maximumScore: 50, gradePoint: 4, isPassing: true },
      { label: 'F', description: 'Fail (Provisional)', minimumScore: 0, maximumScore: 40, gradePoint: 0, isPassing: false },
    ],
  },
];

export function getGradeProfileById(
  gradeProfileId: string,
  customGradeProfile?: GradeProfile | null
): GradeProfile {
  if (gradeProfileId === GRADE_PROFILE_CUSTOM_ID && customGradeProfile) {
    return customGradeProfile;
  }
  return (
    GRADE_PROFILES.find((p) => p.gradeProfileId === gradeProfileId) ?? GRADE_PROFILES[0]!
  );
}
