import type { GradeProfile, GradeScaleEntry, RoundingPolicy } from '../domain/grades/types';
import { CALCULATION_EPSILON, roundTo } from './formatting';

export interface GradeConversionResult {
  matchedGrade: GradeScaleEntry | null;
  roundedScoreUsed: number | null;
  isAvailable: boolean;
  isOfficial: boolean;
  warningBadge: string | null;
  explanation: string;
}

export function applyRoundingPolicy(score: number, policy: RoundingPolicy): number {
  switch (policy) {
    case 'nearest_integer':
      return Math.round(score + Number.EPSILON);
    case 'ceil_integer':
      return Math.ceil(score - 1e-12);
    case 'two_decimals':
      return roundTo(score, 2);
    case 'none':
    default:
      return score;
  }
}

export function convertScoreToGrade(
  rawScore: number | null,
  gradeProfile: GradeProfile
): GradeConversionResult {
  if (gradeProfile.mode === 'none' || gradeProfile.grades.length === 0) {
    return {
      matchedGrade: null,
      roundedScoreUsed: null,
      isAvailable: false,
      isOfficial: false,
      warningBadge: 'NO OFFICIAL GRADE SCALE CONFIGURED',
      explanation:
        'No official grade boundary table is configured. Weighted subject marks are shown without inventing letter grades.',
    };
  }

  if (rawScore === null || !Number.isFinite(rawScore)) {
    return {
      matchedGrade: null,
      roundedScoreUsed: null,
      isAvailable: false,
      isOfficial: gradeProfile.mode === 'verified',
      warningBadge:
        gradeProfile.mode === 'provisional' ? 'ESTIMATE — NOT AN OFFICIAL GRADE' : null,
      explanation: 'Score is not yet available for grade lookup.',
    };
  }

  const scoreForLookup = applyRoundingPolicy(rawScore, gradeProfile.roundingPolicy);
  const sortedGrades = [...gradeProfile.grades].sort(
    (a, b) => b.minimumScore - a.minimumScore
  );

  let matched: GradeScaleEntry | null = null;
  for (let i = 0; i < sortedGrades.length; i += 1) {
    const entry = sortedGrades[i]!;
    const minOk = scoreForLookup + CALCULATION_EPSILON >= entry.minimumScore;
    if (!minOk) continue;

    if (gradeProfile.boundaryPolicy === 'both_inclusive_closed_top') {
      if (scoreForLookup - CALCULATION_EPSILON <= entry.maximumScore) {
        matched = entry;
        break;
      }
    } else {
      // lower_inclusive: [min, max), with top band inclusive at 100
      const isTopBand = i === 0 || entry.maximumScore >= 100;
      const maxOk = isTopBand
        ? scoreForLookup - CALCULATION_EPSILON <= entry.maximumScore
        : scoreForLookup + CALCULATION_EPSILON < entry.maximumScore;
      if (maxOk) {
        matched = entry;
        break;
      }
    }
  }

  const isOfficial = gradeProfile.mode === 'verified' && gradeProfile.status === 'verified';
  const warningBadge = isOfficial ? null : 'ESTIMATE — NOT AN OFFICIAL GRADE';

  if (!matched) {
    return {
      matchedGrade: null,
      roundedScoreUsed: scoreForLookup,
      isAvailable: false,
      isOfficial,
      warningBadge,
      explanation: `Score ${scoreForLookup.toFixed(2)} did not match any configured grade range in "${gradeProfile.profileName}".`,
    };
  }

  return {
    matchedGrade: matched,
    roundedScoreUsed: scoreForLookup,
    isAvailable: true,
    isOfficial,
    warningBadge,
    explanation: `${matched.label} (${matched.gradePoint} GP) under ${gradeProfile.profileName} (score evaluated: ${scoreForLookup.toFixed(2)}).`,
  };
}
