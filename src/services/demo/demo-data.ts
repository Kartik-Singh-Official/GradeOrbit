import {
  PROFILE_A_RELATIVE_SIX_ID,
  PROFILE_NO_CLASS_CIE_ONLY_ID,
  PROFILE_NO_CLASS_CIE_SEE_ID,
  PROFILE_TECH_COMM_ID,
} from '../../data/assessment-profiles/profiles';
import { GRADE_PROFILE_PROVISIONAL_10PT_ID } from '../../data/grade-profiles/profiles';
import { SSAHE_BE_2026_SCHEME_ID } from '../../data/schemes/ssahe-be-2026';
import type { StudentWorkspace } from '../../domain/scenarios/types';
import { createDefaultWorkspace } from '../persistence/storage';

export function createDemoWorkspace(): StudentWorkspace {
  const base = createDefaultWorkspace();
  const now = new Date().toISOString();

  return {
    ...base,
    isDemoMode: true,
    selectedProgrammeId: 'cse',
    selectedSchemeId: SSAHE_BE_2026_SCHEME_ID,
    selectedSemesterId: 'sem-1',
    selectedGradeProfileId: GRADE_PROFILE_PROVISIONAL_10PT_ID,
    courseAssessments: {
      'sem1-26sscs102': {
        courseId: 'sem1-26sscs102',
        assessmentProfileId: PROFILE_A_RELATIVE_SIX_ID,
        absentPolicy: 'zero',
        entries: {
          attendance: {
            componentId: 'attendance',
            status: 'completed',
            marksObtained: 91,
            maximumMarks: 100,
            lectureAttendancePct: 89,
            labAttendancePct: 93,
          },
          lecture_lab_quiz: { componentId: 'lecture_lab_quiz', status: 'upcoming', marksObtained: null, maximumMarks: 100 },
          post_class_quiz: { componentId: 'post_class_quiz', status: 'upcoming', marksObtained: null, maximumMarks: 100 },
          mid_sem: { componentId: 'mid_sem', status: 'completed', marksObtained: 87.67, maximumMarks: 100 },
          end_sem: { componentId: 'end_sem', status: 'upcoming', marksObtained: null, maximumMarks: 100 },
        },
        contests: [
          { contestId: 'contest-1', label: 'Contest 1', status: 'completed', marksObtained: 80, maximumMarks: 100 },
          { contestId: 'contest-2', label: 'Contest 2', status: 'completed', marksObtained: 64.4, maximumMarks: 100 },
          { contestId: 'contest-3', label: 'Contest 3', status: 'completed', marksObtained: 84, maximumMarks: 100 },
          { contestId: 'contest-4', label: 'Contest 4', status: 'upcoming', marksObtained: null, maximumMarks: 100 },
        ],
      },
      'sem1-26sscs103': {
        courseId: 'sem1-26sscs103',
        assessmentProfileId: PROFILE_A_RELATIVE_SIX_ID,
        absentPolicy: 'zero',
        entries: {
          attendance: {
            componentId: 'attendance',
            status: 'completed',
            marksObtained: 92,
            maximumMarks: 100,
            lectureAttendancePct: 90,
            labAttendancePct: 94,
          },
          lecture_lab_quiz: { componentId: 'lecture_lab_quiz', status: 'upcoming', marksObtained: null, maximumMarks: 100 },
          post_class_quiz: { componentId: 'post_class_quiz', status: 'upcoming', marksObtained: null, maximumMarks: 100 },
          mid_sem: { componentId: 'mid_sem', status: 'completed', marksObtained: 92.31, maximumMarks: 100 },
          end_sem: { componentId: 'end_sem', status: 'upcoming', marksObtained: null, maximumMarks: 100 },
        },
        contests: [
          { contestId: 'contest-1', label: 'Contest 1', status: 'completed', marksObtained: 96, maximumMarks: 100 },
          { contestId: 'contest-2', label: 'Contest 2', status: 'completed', marksObtained: 94, maximumMarks: 100 },
          { contestId: 'contest-3', label: 'Contest 3', status: 'completed', marksObtained: 160, maximumMarks: 200 },
          { contestId: 'contest-4', label: 'Contest 4', status: 'upcoming', marksObtained: null, maximumMarks: 100 },
        ],
      },
      'sem1-26ssma101': {
        courseId: 'sem1-26ssma101',
        assessmentProfileId: PROFILE_A_RELATIVE_SIX_ID,
        absentPolicy: 'zero',
        entries: {
          attendance: { componentId: 'attendance', status: 'completed', marksObtained: 86, maximumMarks: 100 },
          lecture_lab_quiz: { componentId: 'lecture_lab_quiz', status: 'upcoming', marksObtained: null, maximumMarks: 100 },
          post_class_quiz: { componentId: 'post_class_quiz', status: 'upcoming', marksObtained: null, maximumMarks: 100 },
          mid_sem: { componentId: 'mid_sem', status: 'completed', marksObtained: 36, maximumMarks: 100 },
          end_sem: { componentId: 'end_sem', status: 'upcoming', marksObtained: null, maximumMarks: 100 },
        },
        contests: [
          { contestId: 'contest-1', label: 'Contest 1', status: 'completed', marksObtained: 72, maximumMarks: 100 },
          { contestId: 'contest-2', label: 'Contest 2', status: 'completed', marksObtained: 48, maximumMarks: 100 },
          { contestId: 'contest-3', label: 'Contest 3', status: 'completed', marksObtained: 72, maximumMarks: 100 },
          { contestId: 'contest-4', label: 'Contest 4', status: 'upcoming', marksObtained: null, maximumMarks: 100 },
        ],
      },
      'sem1-26sscs104': {
        courseId: 'sem1-26sscs104',
        assessmentProfileId: PROFILE_NO_CLASS_CIE_SEE_ID,
        absentPolicy: 'zero',
        entries: {
          mid_sem: { componentId: 'mid_sem', status: 'completed', marksObtained: 85, maximumMarks: 100 },
          quizzes_abl: { componentId: 'quizzes_abl', status: 'upcoming', marksObtained: null, maximumMarks: 100 },
          end_sem: { componentId: 'end_sem', status: 'upcoming', marksObtained: null, maximumMarks: 100 },
        },
        contests: [],
      },
      'sem1-26hsie107': {
        courseId: 'sem1-26hsie107',
        assessmentProfileId: PROFILE_NO_CLASS_CIE_SEE_ID,
        absentPolicy: 'zero',
        entries: {
          mid_sem: { componentId: 'mid_sem', status: 'completed', marksObtained: 55, maximumMarks: 100 },
          quizzes_abl: { componentId: 'quizzes_abl', status: 'upcoming', marksObtained: null, maximumMarks: 100 },
          end_sem: { componentId: 'end_sem', status: 'upcoming', marksObtained: null, maximumMarks: 100 },
        },
        contests: [],
      },
      'sem1-26hsck108': {
        courseId: 'sem1-26hsck108',
        assessmentProfileId: PROFILE_TECH_COMM_ID,
        absentPolicy: 'zero',
        entries: {
          attendance: { componentId: 'attendance', status: 'completed', marksObtained: 90, maximumMarks: 100 },
          mid_sem: { componentId: 'mid_sem', status: 'completed', marksObtained: 97.5, maximumMarks: 100 },
          activities_abl: { componentId: 'activities_abl', status: 'upcoming', marksObtained: null, maximumMarks: 100 },
        },
        contests: [],
      },
      'sem1-26hsik109': {
        courseId: 'sem1-26hsik109',
        assessmentProfileId: PROFILE_NO_CLASS_CIE_ONLY_ID,
        absentPolicy: 'zero',
        entries: {
          mid_sem: { componentId: 'mid_sem', status: 'completed', marksObtained: 60, maximumMarks: 100 },
          assignments_abl: { componentId: 'assignments_abl', status: 'upcoming', marksObtained: null, maximumMarks: 100 },
        },
        contests: [],
      },
    },
    lastUpdated: now,
  };
}
