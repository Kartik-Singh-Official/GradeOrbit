import { describe, expect, it } from 'vitest';
import {
  getAssessmentProfileById,
  PROFILE_A_RELATIVE_SIX_ID,
  PROFILE_B_INTEGRATED_ID,
  PROFILE_B_LABORATORY_ID,
  PROFILE_B_NON_INTEGRATED_ID,
} from '../../data/assessment-profiles/profiles';
import { createEmptyCourseAssessmentState } from '../defaults';
import { evaluateCourseAssessment } from '../weighted-score';

describe('weighted score & CIE/SEE engine', () => {
  it('handles empty state without treating blank inputs as zero', () => {
    const profile = getAssessmentProfileById(PROFILE_A_RELATIVE_SIX_ID)!;
    const state = createEmptyCourseAssessmentState('sem1-26sscs102', profile);
    const result = evaluateCourseAssessment(profile, state);

    expect(result.confirmedScore).toBe(0);
    expect(result.projectedScore).toBe(0);
    expect(result.remainingWeight).toBe(100);
    expect(result.maxAchievableScore).toBe(100);
    expect(result.unknownCount).toBe(9); // 5 scalar + 4 contests
    expect(result.isFullyConfirmed).toBe(false);
  });

  it('computes decimal marks, differing max marks, and expected vs confirmed splits accurately', () => {
    const profile = getAssessmentProfileById(PROFILE_A_RELATIVE_SIX_ID)!;
    const state = createEmptyCourseAssessmentState('sem1-26sscs102', profile);

    state.entries.attendance = { componentId: 'attendance', status: 'completed', marksObtained: 88, maximumMarks: 100 }; // 3
    state.entries.lecture_lab_quiz = { componentId: 'lecture_lab_quiz', status: 'completed', marksObtained: 18, maximumMarks: 20 }; // 9
    state.entries.post_class_quiz = { componentId: 'post_class_quiz', status: 'expected', marksObtained: 8, maximumMarks: 10 }; // 4 projected
    state.contests = [
      { contestId: 'contest-1', label: 'Contest 1', status: 'completed', marksObtained: 80, maximumMarks: 100 },
      { contestId: 'contest-2', label: 'Contest 2', status: 'completed', marksObtained: 70, maximumMarks: 100 },
      { contestId: 'contest-3', label: 'Contest 3', status: 'completed', marksObtained: 90, maximumMarks: 100 },
      { contestId: 'contest-4', label: 'Contest 4', status: 'upcoming', marksObtained: null, maximumMarks: 100 },
    ]; // confirmed 12
    state.entries.mid_sem = { componentId: 'mid_sem', status: 'completed', marksObtained: 43.835, maximumMarks: 50 }; // 21.9175
    state.entries.end_sem = { componentId: 'end_sem', status: 'upcoming', marksObtained: null, maximumMarks: 100 };

    const result = evaluateCourseAssessment(profile, state);
    expect(result.confirmedScore).toBeCloseTo(3 + 9 + 12 + 21.9175, 6);
    expect(result.projectedScore).toBeCloseTo(3 + 9 + 4 + 12 + 21.9175, 6);
    expect(result.remainingWeight).toBeCloseTo(5 + 1.5 + 40, 6); // post_class (5) + contest4 improvement over 70% (1.5) + end_sem (40)
    expect(result.hasExpectedInputs).toBe(true);
    // Completed weight for projected = 5 (att) + 10 (lecQuiz) + 5 (postQuiz) + 15 (3 contests) + 25 (mid) = 60
    expect(result.projectedWeightCompleted).toBeCloseTo(60, 6);
    expect(result.normalizedProjectedScore).toBeCloseTo(((3 + 9 + 4 + 12 + 21.9175) / 60) * 100, 6);
  });

  it('handles exempt and not_applicable components by excluding them from applicableMaxWeight', () => {
    const profile = getAssessmentProfileById(PROFILE_A_RELATIVE_SIX_ID)!;
    const state = createEmptyCourseAssessmentState('sem1-26sscs102', profile);
    state.entries.post_class_quiz = { componentId: 'post_class_quiz', status: 'not_applicable', marksObtained: null, maximumMarks: 100 };
    state.entries.attendance = { componentId: 'attendance', status: 'exempt', marksObtained: null, maximumMarks: 100 };

    const result = evaluateCourseAssessment(profile, state);
    expect(result.applicableMaxWeight).toBe(90);
  });

  it('flags negative and over-maximum validation errors', () => {
    const profile = getAssessmentProfileById(PROFILE_A_RELATIVE_SIX_ID)!;
    const state = createEmptyCourseAssessmentState('sem1-26sscs102', profile);
    state.entries.mid_sem = { componentId: 'mid_sem', status: 'completed', marksObtained: 55, maximumMarks: 50 };
    state.entries.post_class_quiz = { componentId: 'post_class_quiz', status: 'completed', marksObtained: -1, maximumMarks: 10 };

    const result = evaluateCourseAssessment(profile, state);
    expect(result.hasValidationErrors).toBe(true);
  });

  it('evaluates Profile B Integrated, Non-Integrated, and Laboratory totals & provisional 40% eligibility checks', () => {
    const integrated = getAssessmentProfileById(PROFILE_B_INTEGRATED_ID)!;
    const intState = createEmptyCourseAssessmentState('c1', integrated);
    intState.entries.theory_ia = { componentId: 'theory_ia', status: 'completed', marksObtained: 24, maximumMarks: 30 };
    intState.entries.pla = { componentId: 'pla', status: 'completed', marksObtained: 8, maximumMarks: 10 };
    intState.entries.abl = { componentId: 'abl', status: 'completed', marksObtained: 1, maximumMarks: 5 }; // 20% < 40%
    intState.entries.lab_cie = { componentId: 'lab_cie', status: 'completed', marksObtained: 4, maximumMarks: 5 };
    intState.entries.see = { componentId: 'see', status: 'expected', marksObtained: 40, maximumMarks: 50 };

    const intRes = evaluateCourseAssessment(integrated, intState, { seeEligibilityEnabled: true });
    expect(intRes.cieSeeDetail.cieConfirmed).toBeCloseTo(37, 6);
    expect(intRes.cieSeeDetail.seeProjected).toBeCloseTo(40, 6);
    expect(intRes.confirmedScore).toBeCloseTo(37, 6);
    expect(intRes.projectedScore).toBeCloseTo(77, 6);
    const ablCheck = intRes.cieSeeDetail.eligibilityChecks.find((c) => c.componentId === 'abl');
    expect(ablCheck?.outcome).toBe('below_threshold_provisional');

    const nonInt = getAssessmentProfileById(PROFILE_B_NON_INTEGRATED_ID)!;
    const nonIntState = createEmptyCourseAssessmentState('c2', nonInt);
    nonIntState.entries.theory_ia = { componentId: 'theory_ia', status: 'completed', marksObtained: 32, maximumMarks: 40 };
    nonIntState.entries.abl = { componentId: 'abl', status: 'completed', marksObtained: 8, maximumMarks: 10 };
    nonIntState.entries.see = { componentId: 'see', status: 'completed', marksObtained: 45, maximumMarks: 50 };
    const nonIntRes = evaluateCourseAssessment(nonInt, nonIntState);
    expect(nonIntRes.confirmedScore).toBeCloseTo(85, 6);
    expect(nonIntRes.cieSeeDetail.cieMax).toBe(50);
    expect(nonIntRes.cieSeeDetail.seeMax).toBe(50);

    const lab = getAssessmentProfileById(PROFILE_B_LABORATORY_ID)!;
    const labState = createEmptyCourseAssessmentState('c3', lab);
    labState.entries.pla = { componentId: 'pla', status: 'completed', marksObtained: 27, maximumMarks: 30 };
    labState.entries.lab_cie = { componentId: 'lab_cie', status: 'completed', marksObtained: 18, maximumMarks: 20 };
    labState.entries.see = { componentId: 'see', status: 'completed', marksObtained: 44, maximumMarks: 50 };
    const labRes = evaluateCourseAssessment(lab, labState);
    expect(labRes.confirmedScore).toBeCloseTo(89, 6);
  });
});
