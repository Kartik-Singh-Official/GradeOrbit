import type {
  AssessmentProfile,
  AssessmentStatus,
  ComponentInputType,
  CourseAssessmentState,
} from '../domain/assessments/types';
import {
  getEffectiveRawMarks,
  isConfirmedStatus,
  isExcludedStatus,
  isPendingOrUnknownStatus,
  validateComponentMarks,
} from './assessment-status';
import {
  computeAveragedAttendancePercentage,
  evaluateAttendanceComponent,
  type AttendanceConversionResult,
} from './attendance';
import { evaluateCieSee, type CieSeeEvaluation } from './cie-see';
import { evaluateContestsBestThree, type ContestEvaluationResult } from './contest-selection';

export interface ComponentBreakdownItem {
  componentId: string;
  name: string;
  shortLabel: string;
  inputType: ComponentInputType;
  categoryGroup: string;
  weight: number;
  applicableMaxWeight: number;
  status: AssessmentStatus;
  marksObtained: number | null;
  maximumMarks: number;
  confirmedContribution: number;
  projectedContribution: number;
  confirmedCompletedWeight: number;
  projectedCompletedWeight: number;
  maxPossibleContribution: number;
  remainingWeight: number;
  validationError: string | null;
  explanation: string;
}

export interface CourseAssessmentResult {
  courseId: string;
  profileId: string;
  profileName: string;
  confirmedScore: number;
  projectedScore: number;
  confirmedWeightCompleted: number;
  projectedWeightCompleted: number;
  /** Pace-based score out of applicableMaxWeight (e.g. 35/40 completed = 87.50/100) */
  normalizedProjectedScore: number | null;
  remainingWeight: number;
  unenteredWeight: number;
  applicableMaxWeight: number;
  maxAchievableScore: number;
  unknownCount: number;
  expectedCount: number;
  confirmedCount: number;
  hasExpectedInputs: boolean;
  isFullyConfirmed: boolean;
  hasValidationErrors: boolean;
  componentBreakdowns: ComponentBreakdownItem[];
  attendanceDetail: AttendanceConversionResult | null;
  contestDetail: ContestEvaluationResult | null;
  cieSeeDetail: CieSeeEvaluation;
}

export function evaluateCourseAssessment(
  profile: AssessmentProfile,
  state: CourseAssessmentState,
  options?: { seeEligibilityEnabled?: boolean }
): CourseAssessmentResult {
  const breakdowns: ComponentBreakdownItem[] = [];
  let confirmedScore = 0;
  let projectedScore = 0;
  let confirmedWeightCompleted = 0;
  let projectedWeightCompleted = 0;
  let remainingWeight = 0;
  let unenteredWeight = 0;
  let applicableMaxWeight = 0;
  let maxAchievableScore = 0;
  let unknownCount = 0;
  let expectedCount = 0;
  let confirmedCount = 0;
  let hasValidationErrors = false;
  let attendanceDetail: AttendanceConversionResult | null = null;
  let contestDetail: ContestEvaluationResult | null = null;

  for (const def of profile.components) {
    if (def.inputType === 'contest_best_three') {
      const contestEval = evaluateContestsBestThree(
        state.contests,
        def.weight,
        state.absentPolicy
      );
      contestDetail = contestEval;

      if (contestEval.hasValidationErrors) {
        hasValidationErrors = true;
      }

      const contestExpectedCount = state.contests.filter((c) => c.status === 'expected').length;
      unknownCount += contestEval.unknownCount;
      expectedCount += contestExpectedCount;
      confirmedCount += contestEval.confirmedCount;

      const perContestWeight = def.weight / 3;
      const compConfWeight = Math.min(3, contestEval.confirmedCount) * perContestWeight;
      const compProjWeight = Math.min(3, contestEval.projectedCount) * perContestWeight;

      confirmedScore += contestEval.confirmedContribution;
      projectedScore += contestEval.projectedContribution;
      confirmedWeightCompleted += compConfWeight;
      projectedWeightCompleted += compProjWeight;
      remainingWeight += contestEval.remainingWeight;
      applicableMaxWeight += contestEval.applicableMaxWeight;
      maxAchievableScore += contestEval.maxPossibleContribution;

      const missingSlots = Math.max(0, 3 - contestEval.confirmedCount - contestExpectedCount);
      unenteredWeight += missingSlots * perContestWeight;

      const aggregateStatus: AssessmentStatus =
        contestEval.unknownCount === 0 && contestExpectedCount === 0
          ? 'completed'
          : contestExpectedCount > 0
            ? 'expected'
            : contestEval.confirmedCount > 0
              ? 'upcoming'
              : 'not_entered';

      breakdowns.push({
        componentId: def.componentId,
        name: def.name,
        shortLabel: def.shortLabel,
        inputType: def.inputType,
        categoryGroup: def.categoryGroup,
        weight: def.weight,
        applicableMaxWeight: contestEval.applicableMaxWeight,
        status: aggregateStatus,
        marksObtained: null,
        maximumMarks: def.defaultMaxMarks,
        confirmedContribution: contestEval.confirmedContribution,
        projectedContribution: contestEval.projectedContribution,
        confirmedCompletedWeight: compConfWeight,
        projectedCompletedWeight: compProjWeight,
        maxPossibleContribution: contestEval.maxPossibleContribution,
        remainingWeight: contestEval.remainingWeight,
        validationError: contestEval.hasValidationErrors ? 'Check contest marks for validation errors.' : null,
        explanation: contestEval.explanation,
      });
      continue;
    }

    const entry = state.entries[def.componentId] ?? {
      componentId: def.componentId,
      status: 'not_entered' as AssessmentStatus,
      marksObtained: null,
      maximumMarks: def.defaultMaxMarks,
    };

    if (def.inputType === 'percentage_band') {
      const hasSplitAttendance =
        entry.lectureAttendancePct !== undefined || entry.labAttendancePct !== undefined;
      const avgResult = hasSplitAttendance
        ? computeAveragedAttendancePercentage(entry.lectureAttendancePct, entry.labAttendancePct)
        : { percentage: entry.marksObtained, error: null };
      const effectivePct =
        avgResult.percentage !== null ? avgResult.percentage : entry.marksObtained;

      const attEval = evaluateAttendanceComponent(effectivePct, entry.status, def.weight);
      if (avgResult.error) {
        attEval.isValid = false;
        attEval.error = avgResult.error;
      }
      attendanceDetail = attEval;

      if (!attEval.isValid) {
        hasValidationErrors = true;
      }

      const excluded = isExcludedStatus(entry.status, state.absentPolicy);
      const applicableWeight = excluded ? 0 : def.weight;

      let compConfWeight = 0;
      let compProjWeight = 0;

      if (isPendingOrUnknownStatus(entry.status)) {
        unknownCount += 1;
        unenteredWeight += applicableWeight;
      } else if (entry.status === 'expected' && attEval.isValid) {
        expectedCount += 1;
        compProjWeight = applicableWeight;
      } else if (isConfirmedStatus(entry.status, state.absentPolicy) && attEval.isValid) {
        confirmedCount += 1;
        compConfWeight = applicableWeight;
        compProjWeight = applicableWeight;
      }

      confirmedScore += attEval.confirmedContribution;
      projectedScore += attEval.projectedContribution;
      confirmedWeightCompleted += compConfWeight;
      projectedWeightCompleted += compProjWeight;
      remainingWeight += attEval.remainingWeight;
      applicableMaxWeight += applicableWeight;
      maxAchievableScore += attEval.maxPossibleContribution;

      const explanation =
        attEval.marksOutOfFive !== null
          ? `${attEval.percentage?.toFixed(1)}% falls in band ${attEval.bandLabel} → ${attEval.marksOutOfFive} / 5 marks.`
          : excluded
            ? 'Marked exempt / not applicable.'
            : 'Attendance percentage not yet confirmed; not treated as zero.';

      breakdowns.push({
        componentId: def.componentId,
        name: def.name,
        shortLabel: def.shortLabel,
        inputType: def.inputType,
        categoryGroup: def.categoryGroup,
        weight: def.weight,
        applicableMaxWeight: applicableWeight,
        status: entry.status,
        marksObtained: effectivePct,
        maximumMarks: 100,
        confirmedContribution: attEval.confirmedContribution,
        projectedContribution: attEval.projectedContribution,
        confirmedCompletedWeight: compConfWeight,
        projectedCompletedWeight: compProjWeight,
        maxPossibleContribution: attEval.maxPossibleContribution,
        remainingWeight: attEval.remainingWeight,
        validationError: attEval.error,
        explanation,
      });
      continue;
    }

    // Standard raw marks component
    const validation = validateComponentMarks(entry.marksObtained, entry.maximumMarks, entry.status);
    if (!validation.isValid) {
      hasValidationErrors = true;
    }

    const excluded = isExcludedStatus(entry.status, state.absentPolicy);
    if (excluded) {
      breakdowns.push({
        componentId: def.componentId,
        name: def.name,
        shortLabel: def.shortLabel,
        inputType: def.inputType,
        categoryGroup: def.categoryGroup,
        weight: def.weight,
        applicableMaxWeight: 0,
        status: entry.status,
        marksObtained: entry.marksObtained,
        maximumMarks: entry.maximumMarks,
        confirmedContribution: 0,
        projectedContribution: 0,
        confirmedCompletedWeight: 0,
        projectedCompletedWeight: 0,
        maxPossibleContribution: 0,
        remainingWeight: 0,
        validationError: null,
        explanation:
          entry.status === 'absent'
            ? 'Absent excluded from denominator per active absent policy.'
            : 'Exempt or not applicable; excluded from score.',
      });
      continue;
    }

    const raw = getEffectiveRawMarks(entry.marksObtained, entry.status, state.absentPolicy);

    if (isPendingOrUnknownStatus(entry.status) || !validation.isValid || raw === null) {
      unknownCount += 1;
      unenteredWeight += def.weight;
      remainingWeight += def.weight;
      applicableMaxWeight += def.weight;
      maxAchievableScore += def.weight;

      breakdowns.push({
        componentId: def.componentId,
        name: def.name,
        shortLabel: def.shortLabel,
        inputType: def.inputType,
        categoryGroup: def.categoryGroup,
        weight: def.weight,
        applicableMaxWeight: def.weight,
        status: entry.status,
        marksObtained: entry.marksObtained,
        maximumMarks: entry.maximumMarks,
        confirmedContribution: 0,
        projectedContribution: 0,
        confirmedCompletedWeight: 0,
        projectedCompletedWeight: 0,
        maxPossibleContribution: def.weight,
        remainingWeight: def.weight,
        validationError: validation.error,
        explanation:
          validation.error ??
          'Pending or not entered; contributes 0 to confirmed score while keeping full remaining weight available.',
      });
      continue;
    }

    const weighted = (raw / entry.maximumMarks) * def.weight;
    applicableMaxWeight += def.weight;

    if (isConfirmedStatus(entry.status, state.absentPolicy)) {
      confirmedCount += 1;
      confirmedScore += weighted;
      projectedScore += weighted;
      confirmedWeightCompleted += def.weight;
      projectedWeightCompleted += def.weight;
      maxAchievableScore += weighted;

      breakdowns.push({
        componentId: def.componentId,
        name: def.name,
        shortLabel: def.shortLabel,
        inputType: def.inputType,
        categoryGroup: def.categoryGroup,
        weight: def.weight,
        applicableMaxWeight: def.weight,
        status: entry.status,
        marksObtained: raw,
        maximumMarks: entry.maximumMarks,
        confirmedContribution: weighted,
        projectedContribution: weighted,
        confirmedCompletedWeight: def.weight,
        projectedCompletedWeight: def.weight,
        maxPossibleContribution: weighted,
        remainingWeight: 0,
        validationError: null,
        explanation: `(${raw} / ${entry.maximumMarks}) × ${def.weight} = ${weighted.toFixed(2)} confirmed.`,
      });
    } else {
      expectedCount += 1;
      projectedScore += weighted;
      projectedWeightCompleted += def.weight;
      remainingWeight += def.weight;
      maxAchievableScore += def.weight;

      breakdowns.push({
        componentId: def.componentId,
        name: def.name,
        shortLabel: def.shortLabel,
        inputType: def.inputType,
        categoryGroup: def.categoryGroup,
        weight: def.weight,
        applicableMaxWeight: def.weight,
        status: entry.status,
        marksObtained: raw,
        maximumMarks: entry.maximumMarks,
        confirmedContribution: 0,
        projectedContribution: weighted,
        confirmedCompletedWeight: 0,
        projectedCompletedWeight: def.weight,
        maxPossibleContribution: def.weight,
        remainingWeight: def.weight,
        validationError: null,
        explanation: `Expected (${raw} / ${entry.maximumMarks}) × ${def.weight} = ${weighted.toFixed(2)} projected (not yet confirmed).`,
      });
    }
  }

  const cieSeeDetail = evaluateCieSee(
    profile,
    state,
    options?.seeEligibilityEnabled ?? true
  );

  const normalizedProjectedScore =
    projectedWeightCompleted > 0 && applicableMaxWeight > 0
      ? Math.min(applicableMaxWeight, (projectedScore / projectedWeightCompleted) * applicableMaxWeight)
      : null;

  return {
    courseId: state.courseId,
    profileId: profile.profileId,
    profileName: profile.profileName,
    confirmedScore,
    projectedScore,
    confirmedWeightCompleted,
    projectedWeightCompleted,
    normalizedProjectedScore,
    remainingWeight,
    unenteredWeight,
    applicableMaxWeight,
    maxAchievableScore,
    unknownCount,
    expectedCount,
    confirmedCount,
    hasExpectedInputs: expectedCount > 0,
    isFullyConfirmed: unknownCount === 0 && expectedCount === 0 && !hasValidationErrors,
    hasValidationErrors,
    componentBreakdowns: breakdowns,
    attendanceDetail,
    contestDetail,
    cieSeeDetail,
  };
}
