import type {
  AbsentPolicy,
  AssessmentEntry,
  AssessmentProfile,
  ContestEntry,
  CourseAssessmentState,
} from '../domain/assessments/types';

export function createEmptyCourseAssessmentState(
  courseId: string,
  profile: AssessmentProfile,
  absentPolicy: AbsentPolicy = 'zero'
): CourseAssessmentState {
  const entries: Record<string, AssessmentEntry> = {};
  let contests: ContestEntry[] = [];

  for (const component of profile.components) {
    if (component.inputType === 'contest_best_three') {
      contests = [1, 2, 3, 4].map((num) => ({
        contestId: `contest-${num}`,
        label: `Contest ${num}`,
        status: 'not_entered',
        marksObtained: null,
        maximumMarks: component.defaultMaxMarks,
      }));
    } else {
      entries[component.componentId] = {
        componentId: component.componentId,
        status: 'not_entered',
        marksObtained: null,
        maximumMarks: component.defaultMaxMarks,
      };
    }
  }

  return {
    courseId,
    assessmentProfileId: profile.profileId,
    entries,
    contests,
    absentPolicy,
  };
}
