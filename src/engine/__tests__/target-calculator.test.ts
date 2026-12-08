import { describe, expect, it } from 'vitest';
import {
  getAssessmentProfileById,
  PROFILE_A_RELATIVE_SIX_ID,
} from '../../data/assessment-profiles/profiles';
import { getGradeProfileById, GRADE_PROFILE_PROVISIONAL_10PT_ID } from '../../data/grade-profiles/profiles';
import { createEmptyCourseAssessmentState } from '../defaults';
import { compareCourseScenarios } from '../scenario-comparison';
import { calculateCgpaTarget, calculateSgpaTarget, calculateSubjectTarget } from '../target-calculator';
import { evaluateCourseAssessment } from '../weighted-score';

describe('target marks & scenario planner', () => {
  it('classifies subject targets across achieved, achievable, near-max, and impossible', () => {
    const profile = getAssessmentProfileById(PROFILE_A_RELATIVE_SIX_ID)!;
    const state = createEmptyCourseAssessmentState('c1', profile);

    state.entries.attendance = { componentId: 'attendance', status: 'completed', marksObtained: 95, maximumMarks: 100 }; // 5
    state.entries.lecture_lab_quiz = { componentId: 'lecture_lab_quiz', status: 'completed', marksObtained: 9, maximumMarks: 10 }; // 9
    state.entries.post_class_quiz = { componentId: 'post_class_quiz', status: 'completed', marksObtained: 5, maximumMarks: 5 }; // 5
    state.contests = [
      { contestId: 'contest-1', label: 'Contest 1', status: 'completed', marksObtained: 80, maximumMarks: 100 },
      { contestId: 'contest-2', label: 'Contest 2', status: 'completed', marksObtained: 80, maximumMarks: 100 },
      { contestId: 'contest-3', label: 'Contest 3', status: 'completed', marksObtained: 80, maximumMarks: 100 },
      { contestId: 'contest-4', label: 'Contest 4', status: 'completed', marksObtained: 60, maximumMarks: 100 },
    ]; // 12
    state.entries.mid_sem = { componentId: 'mid_sem', status: 'completed', marksObtained: 40, maximumMarks: 50 }; // 20
    // Confirmed so far = 5 + 9 + 5 + 12 + 20 = 51. Remaining = end_sem (40 weight), max = 80 raw.
    state.entries.end_sem = { componentId: 'end_sem', status: 'upcoming', marksObtained: null, maximumMarks: 80 };

    const evalRes = evaluateCourseAssessment(profile, state);
    expect(evalRes.confirmedScore).toBeCloseTo(51, 8);

    const achieved = calculateSubjectTarget(evalRes, 50);
    expect(achieved.status).toBe('already_achieved');

    // Need 75 -> +24 out of 40 = 60% -> 48 / 80
    const achievable = calculateSubjectTarget(evalRes, 75);
    expect(achievable.status).toBe('achievable');
    expect(achievable.componentRequirements[0]!.requiredRawMarks).toBeCloseTo(48, 6);

    // Need 90 -> +39 out of 40 = 97.5% -> near max
    const nearMax = calculateSubjectTarget(evalRes, 90);
    expect(nearMax.status).toBe('achievable_near_max');
    expect(nearMax.componentRequirements[0]!.requiredRawMarks).toBeCloseTo(78, 6);

    // Need 95 -> impossible (max achievable is 91)
    const impossible = calculateSubjectTarget(evalRes, 95);
    expect(impossible.status).toBe('impossible');
    expect(impossible.shortfallFromMax).toBeCloseTo(4, 6);
    expect(impossible.componentRequirements).toHaveLength(0);
  });

  it('computes SGPA and CGPA targets accurately', () => {
    const sgpaTarget = calculateSgpaTarget(
      [
        { recordId: '1', courseCode: 'A', title: 'A', credits: 4, creditType: 'graded', status: 'completed', gradePoint: 8, source: 'manual' },
        { recordId: '2', courseCode: 'B', title: 'B', credits: 4, creditType: 'graded', status: 'incomplete', gradePoint: null, source: 'manual' },
      ],
      9.0
    );
    expect(sgpaTarget.status).toBe('achievable_near_max'); // needs 10.0 in remaining 4 credits
    expect(sgpaTarget.requiredAverageGradePoint).toBeCloseTo(10, 8);

    const impossibleSgpa = calculateSgpaTarget(
      [
        { recordId: '1', courseCode: 'A', title: 'A', credits: 4, creditType: 'graded', status: 'completed', gradePoint: 6, source: 'manual' },
        { recordId: '2', courseCode: 'B', title: 'B', credits: 4, creditType: 'graded', status: 'incomplete', gradePoint: null, source: 'manual' },
      ],
      9.0
    );
    expect(impossibleSgpa.status).toBe('impossible');

    const cgpaTarget = calculateCgpaTarget(20, 160, 20, 8.5);
    expect(cgpaTarget.status).toBe('achievable_near_max');
    expect(cgpaTarget.requiredAverageGradePoint).toBeCloseTo(9.0, 8);
  });

  it('generates conservative, expected, and optimistic scenarios without overwriting completed scores', () => {
    const profile = getAssessmentProfileById(PROFILE_A_RELATIVE_SIX_ID)!;
    const state = createEmptyCourseAssessmentState('c1', profile);
    state.entries.mid_sem = { componentId: 'mid_sem', status: 'completed', marksObtained: 80, maximumMarks: 100 };
    const gradeProfile = getGradeProfileById(GRADE_PROFILE_PROVISIONAL_10PT_ID);

    const scenarios = compareCourseScenarios(profile, state, gradeProfile);
    expect(scenarios).toHaveLength(3);
    const [cons, exp, opt] = scenarios;
    expect(cons!.assessmentResult.projectedScore).toBeLessThan(exp!.assessmentResult.projectedScore);
    expect(exp!.assessmentResult.projectedScore).toBeLessThan(opt!.assessmentResult.projectedScore);
    // Completed mid_sem preserved
    expect(cons!.state.entries.mid_sem!.marksObtained).toBe(80);
  });
});
