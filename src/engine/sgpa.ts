import type { FailedCoursePolicy, SemesterCourseGradeRecord } from '../domain/gpa/types';

export interface SgpaCourseDetail {
  record: SemesterCourseGradeRecord;
  includedInConfirmed: boolean;
  includedInProjected: boolean;
  exclusionReason: string | null;
  weightedPoints: number | null;
}

export interface SgpaResult {
  confirmedSgpa: number | null;
  projectedSgpa: number | null;
  confirmedCredits: number;
  projectedCredits: number;
  confirmedWeightedPoints: number;
  projectedWeightedPoints: number;
  totalSchemeGradedCredits: number;
  nonCreditCount: number;
  incompleteCount: number;
  courseDetails: SgpaCourseDetail[];
  formulaSummary: string;
}

export function calculateSgpa(
  courses: SemesterCourseGradeRecord[],
  policies: { failedCoursePolicy: FailedCoursePolicy } = { failedCoursePolicy: 'include_zero_in_gpa' }
): SgpaResult {
  let confirmedCredits = 0;
  let projectedCredits = 0;
  let confirmedWeightedPoints = 0;
  let projectedWeightedPoints = 0;
  let totalSchemeGradedCredits = 0;
  let nonCreditCount = 0;
  let incompleteCount = 0;

  const courseDetails: SgpaCourseDetail[] = courses.map((record) => {
    if (record.creditType === 'non_credit' || record.credits === null || record.credits <= 0) {
      nonCreditCount += 1;
      return {
        record,
        includedInConfirmed: false,
        includedInProjected: false,
        exclusionReason: 'PP / non-credit course (excluded from SGPA numerator and denominator).',
        weightedPoints: null,
      };
    }

    totalSchemeGradedCredits += record.credits;

    if (record.status === 'incomplete' || record.gradePoint === null || !Number.isFinite(record.gradePoint)) {
      incompleteCount += 1;
      return {
        record,
        includedInConfirmed: false,
        includedInProjected: false,
        exclusionReason: 'Grade point not yet available (excluded rather than treated as 0).',
        weightedPoints: null,
      };
    }

    const isFailing = record.isPassing === false || record.gradePoint === 0;
    if (isFailing && policies.failedCoursePolicy === 'exclude_until_cleared') {
      return {
        record,
        includedInConfirmed: false,
        includedInProjected: false,
        exclusionReason: 'Excluded under active backlog policy (exclude failed courses until cleared).',
        weightedPoints: 0,
      };
    }

    const weightedPoints = record.credits * record.gradePoint;

    if (record.status === 'completed') {
      confirmedCredits += record.credits;
      confirmedWeightedPoints += weightedPoints;
      projectedCredits += record.credits;
      projectedWeightedPoints += weightedPoints;
      return {
        record,
        includedInConfirmed: true,
        includedInProjected: true,
        exclusionReason: null,
        weightedPoints,
      };
    }

    // status === 'projected'
    projectedCredits += record.credits;
    projectedWeightedPoints += weightedPoints;
    return {
      record,
      includedInConfirmed: false,
      includedInProjected: true,
      exclusionReason: 'Projected grade (included in Projected SGPA only, not Confirmed SGPA).',
      weightedPoints,
    };
  });

  const confirmedSgpa =
    confirmedCredits > 0 ? confirmedWeightedPoints / confirmedCredits : null;
  const projectedSgpa =
    projectedCredits > 0 ? projectedWeightedPoints / projectedCredits : null;

  const formulaSummary =
    projectedCredits > 0
      ? `SGPA = Σ(credits × gradePoint) / Σ(credits) = ${projectedWeightedPoints.toFixed(2)} / ${projectedCredits}`
      : 'SGPA cannot be computed until at least one graded course has a valid grade point.';

  return {
    confirmedSgpa,
    projectedSgpa,
    confirmedCredits,
    projectedCredits,
    confirmedWeightedPoints,
    projectedWeightedPoints,
    totalSchemeGradedCredits,
    nonCreditCount,
    incompleteCount,
    courseDetails,
    formulaSummary,
  };
}
