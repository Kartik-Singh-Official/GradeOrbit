import type { AssessmentProfile, CourseAssessmentState } from '../domain/assessments/types';
import type { GradeProfile } from '../domain/grades/types';
import { convertScoreToGrade, type GradeConversionResult } from './grade-conversion';
import { evaluateCourseAssessment, type CourseAssessmentResult } from './weighted-score';

export interface ScenarioAssumptionProfile {
  label: 'conservative' | 'expected' | 'optimistic';
  title: string;
  percentageOfMaxForPending: number;
  attendancePercentForPending: number;
}

export const DEFAULT_SCENARIO_ASSUMPTIONS: ScenarioAssumptionProfile[] = [
  {
    label: 'conservative',
    title: 'Conservative (60% on pending)',
    percentageOfMaxForPending: 60,
    attendancePercentForPending: 78,
  },
  {
    label: 'expected',
    title: 'Expected (75% on pending)',
    percentageOfMaxForPending: 75,
    attendancePercentForPending: 86,
  },
  {
    label: 'optimistic',
    title: 'Optimistic (90% on pending)',
    percentageOfMaxForPending: 90,
    attendancePercentForPending: 94,
  },
];

export interface ScenarioOutcome {
  label: 'conservative' | 'expected' | 'optimistic';
  title: string;
  state: CourseAssessmentState;
  assessmentResult: CourseAssessmentResult;
  gradeResult: GradeConversionResult;
}

export function applyScenarioToPendingAssessments(
  profile: AssessmentProfile,
  baseState: CourseAssessmentState,
  assumption: ScenarioAssumptionProfile
): CourseAssessmentState {
  const nextEntries = { ...baseState.entries };

  for (const def of profile.components) {
    if (def.inputType === 'contest_best_three') continue;

    const existing = nextEntries[def.componentId] ?? {
      componentId: def.componentId,
      status: 'not_entered',
      marksObtained: null,
      maximumMarks: def.defaultMaxMarks,
    };

    if (existing.status === 'not_entered' || existing.status === 'upcoming') {
      if (def.inputType === 'percentage_band') {
        nextEntries[def.componentId] = {
          ...existing,
          status: 'expected',
          marksObtained: assumption.attendancePercentForPending,
          maximumMarks: 100,
        };
      } else {
        const marks = Number(
          ((assumption.percentageOfMaxForPending / 100) * existing.maximumMarks).toFixed(2)
        );
        nextEntries[def.componentId] = {
          ...existing,
          status: 'expected',
          marksObtained: marks,
        };
      }
    }
  }

  const nextContests = baseState.contests.map((contest) => {
    if (contest.status === 'not_entered' || contest.status === 'upcoming') {
      return {
        ...contest,
        status: 'expected' as const,
        marksObtained: Number(
          ((assumption.percentageOfMaxForPending / 100) * contest.maximumMarks).toFixed(2)
        ),
      };
    }
    return contest;
  });

  return {
    ...baseState,
    entries: nextEntries,
    contests: nextContests,
  };
}

export function compareCourseScenarios(
  profile: AssessmentProfile,
  baseState: CourseAssessmentState,
  gradeProfile: GradeProfile,
  assumptions: ScenarioAssumptionProfile[] = DEFAULT_SCENARIO_ASSUMPTIONS
): ScenarioOutcome[] {
  return assumptions.map((assumption) => {
    const scenarioState = applyScenarioToPendingAssessments(profile, baseState, assumption);
    const assessmentResult = evaluateCourseAssessment(profile, scenarioState);
    const gradeResult = convertScoreToGrade(assessmentResult.projectedScore, gradeProfile);

    return {
      label: assumption.label,
      title: assumption.title,
      state: scenarioState,
      assessmentResult,
      gradeResult,
    };
  });
}
