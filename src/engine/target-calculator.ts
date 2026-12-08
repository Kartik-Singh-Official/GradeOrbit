import type { SemesterCourseGradeRecord } from '../domain/gpa/types';
import { CALCULATION_EPSILON } from './formatting';
import { calculateSgpa } from './sgpa';
import type { CourseAssessmentResult } from './weighted-score';

export type TargetStatus =
  | 'already_achieved'
  | 'achievable'
  | 'achievable_near_max'
  | 'impossible'
  | 'indeterminate';

export interface RemainingComponentRequirement {
  componentId: string;
  name: string;
  weight: number;
  maximumMarks: number;
  requiredPercentage: number;
  requiredRawMarks: number;
}

export interface SubjectTargetResult {
  status: TargetStatus;
  targetScore: number;
  confirmedScore: number;
  remainingWeight: number;
  maxAchievableScore: number;
  requiredAveragePercentage: number | null;
  shortfallFromMax: number;
  componentRequirements: RemainingComponentRequirement[];
  explanation: string;
}

export interface GpaTargetResult {
  status: TargetStatus;
  targetGpa: number;
  currentWeightedPoints: number;
  currentCredits: number;
  remainingCredits: number;
  requiredAverageGradePoint: number | null;
  maxAchievableGpa: number | null;
  explanation: string;
}

export function calculateSubjectTarget(
  assessmentResult: CourseAssessmentResult,
  targetScore: number,
  options?: { includeExpectedAsConfirmed?: boolean }
): SubjectTargetResult {
  if (!Number.isFinite(targetScore) || targetScore < 0 || targetScore > 100) {
    return {
      status: 'indeterminate',
      targetScore,
      confirmedScore: assessmentResult.confirmedScore,
      remainingWeight: assessmentResult.remainingWeight,
      maxAchievableScore: assessmentResult.maxAchievableScore,
      requiredAveragePercentage: null,
      shortfallFromMax: 0,
      componentRequirements: [],
      explanation: 'Target score must be between 0 and 100.',
    };
  }

  if (assessmentResult.hasValidationErrors) {
    return {
      status: 'indeterminate',
      targetScore,
      confirmedScore: assessmentResult.confirmedScore,
      remainingWeight: assessmentResult.remainingWeight,
      maxAchievableScore: assessmentResult.maxAchievableScore,
      requiredAveragePercentage: null,
      shortfallFromMax: 0,
      componentRequirements: [],
      explanation: 'Fix validation errors in current marks before computing target requirements.',
    };
  }

  const baseScore = options?.includeExpectedAsConfirmed
    ? assessmentResult.projectedScore
    : assessmentResult.confirmedScore;

  const remainingComponents = assessmentResult.componentBreakdowns.filter((b) =>
    options?.includeExpectedAsConfirmed
      ? b.status === 'not_entered' || b.status === 'upcoming'
      : b.remainingWeight > CALCULATION_EPSILON
  );

  const remainingWeight = remainingComponents.reduce((sum, c) => sum + c.remainingWeight, 0);
  const maxAchievable = Math.min(
    assessmentResult.applicableMaxWeight,
    baseScore + remainingWeight
  );

  if (baseScore + CALCULATION_EPSILON >= targetScore) {
    return {
      status: 'already_achieved',
      targetScore,
      confirmedScore: baseScore,
      remainingWeight,
      maxAchievableScore: maxAchievable,
      requiredAveragePercentage: 0,
      shortfallFromMax: 0,
      componentRequirements: [],
      explanation: `Target of ${targetScore.toFixed(2)} is already reached with current ${options?.includeExpectedAsConfirmed ? 'projected' : 'confirmed'} score (${baseScore.toFixed(2)}).`,
    };
  }

  if (remainingWeight <= CALCULATION_EPSILON) {
    const shortfall = Math.max(0, targetScore - baseScore);
    return {
      status: 'impossible',
      targetScore,
      confirmedScore: baseScore,
      remainingWeight: 0,
      maxAchievableScore: baseScore,
      requiredAveragePercentage: null,
      shortfallFromMax: shortfall,
      componentRequirements: [],
      explanation: `No remaining assessment weight is available. Final score is locked at ${baseScore.toFixed(2)} (${shortfall.toFixed(2)} short of ${targetScore.toFixed(2)}).`,
    };
  }

  if (targetScore > maxAchievable + CALCULATION_EPSILON) {
    const shortfall = targetScore - maxAchievable;
    return {
      status: 'impossible',
      targetScore,
      confirmedScore: baseScore,
      remainingWeight,
      maxAchievableScore: maxAchievable,
      requiredAveragePercentage: null,
      shortfallFromMax: shortfall,
      componentRequirements: [],
      explanation: `Not achievable even with 100% in all remaining assessments. Maximum achievable score is ${maxAchievable.toFixed(2)} (${shortfall.toFixed(2)} below ${targetScore.toFixed(2)}).`,
    };
  }

  const neededGain = Math.max(0, targetScore - baseScore);
  const requiredAveragePercentage = (neededGain / remainingWeight) * 100;

  const componentRequirements: RemainingComponentRequirement[] = remainingComponents.map((c) => {
    const rawNeeded = (requiredAveragePercentage / 100) * c.maximumMarks;
    return {
      componentId: c.componentId,
      name: c.name,
      weight: c.remainingWeight,
      maximumMarks: c.maximumMarks,
      requiredPercentage: requiredAveragePercentage,
      requiredRawMarks: Math.min(c.maximumMarks, Math.max(0, rawNeeded)),
    };
  });

  const status: TargetStatus =
    requiredAveragePercentage >= 90 ? 'achievable_near_max' : 'achievable';

  const singleHint =
    componentRequirements.length === 1
      ? ` Need ${componentRequirements[0]!.requiredRawMarks.toFixed(2)} / ${componentRequirements[0]!.maximumMarks} (${requiredAveragePercentage.toFixed(1)}%) in ${componentRequirements[0]!.name}.`
      : ` Need an average of ${requiredAveragePercentage.toFixed(1)}% across ${componentRequirements.length} remaining components (${remainingWeight.toFixed(2)} remaining weight).`;

  return {
    status,
    targetScore,
    confirmedScore: baseScore,
    remainingWeight,
    maxAchievableScore: maxAchievable,
    requiredAveragePercentage,
    shortfallFromMax: 0,
    componentRequirements,
    explanation:
      status === 'achievable_near_max'
        ? `Achievable only near maximum marks.${singleHint}`
        : `Achievable.${singleHint}`,
  };
}

export function calculateSgpaTarget(
  courses: SemesterCourseGradeRecord[],
  targetSgpa: number,
  maxGradePoint = 10
): GpaTargetResult {
  if (!Number.isFinite(targetSgpa) || targetSgpa < 0 || targetSgpa > maxGradePoint) {
    return {
      status: 'indeterminate',
      targetGpa: targetSgpa,
      currentWeightedPoints: 0,
      currentCredits: 0,
      remainingCredits: 0,
      requiredAverageGradePoint: null,
      maxAchievableGpa: null,
      explanation: `Target SGPA must be between 0 and ${maxGradePoint}.`,
    };
  }

  const sgpaEval = calculateSgpa(courses, { failedCoursePolicy: 'include_zero_in_gpa' });
  const gradedCourses = courses.filter(
    (c) => c.creditType === 'graded' && c.credits !== null && c.credits > 0
  );
  const completedOrLocked = gradedCourses.filter(
    (c) => c.status === 'completed' && c.gradePoint !== null
  );
  const remainingCourses = gradedCourses.filter(
    (c) => c.status !== 'completed' || c.gradePoint === null
  );

  const currentCredits = sgpaEval.confirmedCredits;
  const currentWeightedPoints = sgpaEval.confirmedWeightedPoints;
  const remainingCredits = remainingCourses.reduce((sum, c) => sum + (c.credits ?? 0), 0);
  const totalGradedCredits = currentCredits + remainingCredits;

  if (totalGradedCredits === 0) {
    return {
      status: 'indeterminate',
      targetGpa: targetSgpa,
      currentWeightedPoints: 0,
      currentCredits: 0,
      remainingCredits: 0,
      requiredAverageGradePoint: null,
      maxAchievableGpa: null,
      explanation: 'No graded credits found in the selected semester.',
    };
  }

  const maxAchievableGpa =
    (currentWeightedPoints + remainingCredits * maxGradePoint) / totalGradedCredits;

  if (remainingCredits === 0) {
    const finalSgpa = currentWeightedPoints / currentCredits;
    if (finalSgpa + CALCULATION_EPSILON >= targetSgpa) {
      return {
        status: 'already_achieved',
        targetGpa: targetSgpa,
        currentWeightedPoints,
        currentCredits,
        remainingCredits: 0,
        requiredAverageGradePoint: 0,
        maxAchievableGpa: finalSgpa,
        explanation: `Confirmed SGPA (${finalSgpa.toFixed(2)}) already meets target ${targetSgpa.toFixed(2)}.`,
      };
    }
    return {
      status: 'impossible',
      targetGpa: targetSgpa,
      currentWeightedPoints,
      currentCredits,
      remainingCredits: 0,
      requiredAverageGradePoint: null,
      maxAchievableGpa: finalSgpa,
      explanation: `All ${currentCredits} graded credits are confirmed at SGPA ${finalSgpa.toFixed(2)}; target ${targetSgpa.toFixed(2)} cannot be reached.`,
    };
  }

  const requiredTotalPoints = targetSgpa * totalGradedCredits;
  const neededPoints = requiredTotalPoints - currentWeightedPoints;
  const requiredAvgGp = neededPoints / remainingCredits;

  if (requiredAvgGp <= CALCULATION_EPSILON && completedOrLocked.length > 0) {
    return {
      status: 'already_achieved',
      targetGpa: targetSgpa,
      currentWeightedPoints,
      currentCredits,
      remainingCredits,
      requiredAverageGradePoint: 0,
      maxAchievableGpa,
      explanation: `Confirmed credits (${currentWeightedPoints.toFixed(1)} points across ${currentCredits} credits) already guarantee at least ${targetSgpa.toFixed(2)} SGPA across ${totalGradedCredits} credits.`,
    };
  }

  if (requiredAvgGp > maxGradePoint + CALCULATION_EPSILON) {
    return {
      status: 'impossible',
      targetGpa: targetSgpa,
      currentWeightedPoints,
      currentCredits,
      remainingCredits,
      requiredAverageGradePoint: null,
      maxAchievableGpa,
      explanation: `Target ${targetSgpa.toFixed(2)} requires ${requiredAvgGp.toFixed(2)} GP average in the remaining ${remainingCredits} credits, exceeding the ${maxGradePoint}.00 maximum. Maximum achievable SGPA is ${maxAchievableGpa.toFixed(2)}.`,
    };
  }

  const clampedAvg = Math.max(0, Math.min(maxGradePoint, requiredAvgGp));
  const status: TargetStatus = clampedAvg >= maxGradePoint * 0.9 ? 'achievable_near_max' : 'achievable';

  return {
    status,
    targetGpa: targetSgpa,
    currentWeightedPoints,
    currentCredits,
    remainingCredits,
    requiredAverageGradePoint: clampedAvg,
    maxAchievableGpa,
    explanation: `Across the remaining ${remainingCredits} graded credits, you need a credit-weighted average of ${clampedAvg.toFixed(2)} grade points.`,
  };
}

export function calculateCgpaTarget(
  completedCredits: number,
  completedWeightedPoints: number,
  upcomingCredits: number,
  targetCgpa: number,
  maxGradePoint = 10
): GpaTargetResult {
  if (!Number.isFinite(targetCgpa) || targetCgpa < 0 || targetCgpa > maxGradePoint) {
    return {
      status: 'indeterminate',
      targetGpa: targetCgpa,
      currentWeightedPoints: completedWeightedPoints,
      currentCredits: completedCredits,
      remainingCredits: upcomingCredits,
      requiredAverageGradePoint: null,
      maxAchievableGpa: null,
      explanation: `Target CGPA must be between 0 and ${maxGradePoint}.`,
    };
  }

  const totalCredits = completedCredits + upcomingCredits;
  if (totalCredits <= 0) {
    return {
      status: 'indeterminate',
      targetGpa: targetCgpa,
      currentWeightedPoints: completedWeightedPoints,
      currentCredits: completedCredits,
      remainingCredits: upcomingCredits,
      requiredAverageGradePoint: null,
      maxAchievableGpa: null,
      explanation: 'Enter completed or upcoming graded credits to plan a CGPA target.',
    };
  }

  const maxAchievableGpa =
    (completedWeightedPoints + upcomingCredits * maxGradePoint) / totalCredits;

  if (upcomingCredits <= 0) {
    const currentCgpa = completedWeightedPoints / completedCredits;
    return {
      status: currentCgpa + CALCULATION_EPSILON >= targetCgpa ? 'already_achieved' : 'impossible',
      targetGpa: targetCgpa,
      currentWeightedPoints: completedWeightedPoints,
      currentCredits: completedCredits,
      remainingCredits: 0,
      requiredAverageGradePoint: currentCgpa + CALCULATION_EPSILON >= targetCgpa ? 0 : null,
      maxAchievableGpa: currentCgpa,
      explanation:
        currentCgpa + CALCULATION_EPSILON >= targetCgpa
          ? `Current CGPA (${currentCgpa.toFixed(2)}) already meets target ${targetCgpa.toFixed(2)}.`
          : `No upcoming credits entered. Current CGPA is ${currentCgpa.toFixed(2)}.`,
    };
  }

  const neededPoints = targetCgpa * totalCredits - completedWeightedPoints;
  const requiredAvgGp = neededPoints / upcomingCredits;

  if (requiredAvgGp <= CALCULATION_EPSILON && completedCredits > 0) {
    return {
      status: 'already_achieved',
      targetGpa: targetCgpa,
      currentWeightedPoints: completedWeightedPoints,
      currentCredits: completedCredits,
      remainingCredits: upcomingCredits,
      requiredAverageGradePoint: 0,
      maxAchievableGpa,
      explanation: `Prior weighted points already secure at least ${targetCgpa.toFixed(2)} CGPA across ${totalCredits} total credits.`,
    };
  }

  if (requiredAvgGp > maxGradePoint + CALCULATION_EPSILON) {
    return {
      status: 'impossible',
      targetGpa: targetCgpa,
      currentWeightedPoints: completedWeightedPoints,
      currentCredits: completedCredits,
      remainingCredits: upcomingCredits,
      requiredAverageGradePoint: null,
      maxAchievableGpa,
      explanation: `Reaching ${targetCgpa.toFixed(2)} CGPA requires ${requiredAvgGp.toFixed(2)} SGPA in the next ${upcomingCredits} credits, above the ${maxGradePoint}.00 maximum. Max achievable CGPA is ${maxAchievableGpa.toFixed(2)}.`,
    };
  }

  const clampedAvg = Math.max(0, Math.min(maxGradePoint, requiredAvgGp));
  const status: TargetStatus = clampedAvg >= maxGradePoint * 0.9 ? 'achievable_near_max' : 'achievable';

  return {
    status,
    targetGpa: targetCgpa,
    currentWeightedPoints: completedWeightedPoints,
    currentCredits: completedCredits,
    remainingCredits: upcomingCredits,
    requiredAverageGradePoint: clampedAvg,
    maxAchievableGpa,
    explanation: `You need an SGPA of ${clampedAvg.toFixed(2)} across the upcoming ${upcomingCredits} graded credits to achieve ${targetCgpa.toFixed(2)} CGPA.`,
  };
}
