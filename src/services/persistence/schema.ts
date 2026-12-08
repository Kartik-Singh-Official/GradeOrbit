import { z } from 'zod';

export const WORKSPACE_FORMAT_VERSION = 1;
export const MAX_IMPORT_BYTES = 1_500_000; // 1.5 MB safeguard

export const assessmentStatusSchema = z.enum([
  'not_entered',
  'upcoming',
  'expected',
  'completed',
  'absent',
  'exempt',
  'not_applicable',
]);

export const absentPolicySchema = z.enum(['zero', 'exclude_from_completed']);
export const failedCoursePolicySchema = z.enum(['include_zero_in_gpa', 'exclude_until_cleared']);
export const repeatCoursePolicySchema = z.enum([
  'latest_attempt_replaces',
  'best_attempt_replaces',
  'include_all_attempts',
]);

export const assessmentEntrySchema = z.object({
  componentId: z.string().min(1).max(80),
  status: assessmentStatusSchema,
  marksObtained: z.number().finite().nullable(),
  maximumMarks: z.number().finite().positive().max(10000),
  lectureAttendancePct: z.number().finite().min(0).max(100).nullable().optional(),
  labAttendancePct: z.number().finite().min(0).max(100).nullable().optional(),
});

export const contestEntrySchema = z.object({
  contestId: z.string().min(1).max(80),
  label: z.string().min(1).max(80),
  status: assessmentStatusSchema,
  marksObtained: z.number().finite().nullable(),
  maximumMarks: z.number().finite().positive().max(10000),
});

export const courseAssessmentStateSchema = z.object({
  courseId: z.string().min(1).max(100),
  assessmentProfileId: z.string().min(1).max(100),
  entries: z.record(z.string(), assessmentEntrySchema),
  contests: z.array(contestEntrySchema).max(10),
  absentPolicy: absentPolicySchema,
});

export const gradeScaleEntrySchema = z.object({
  label: z.string().min(1).max(20),
  description: z.string().max(120),
  minimumScore: z.number().finite().min(0).max(100),
  maximumScore: z.number().finite().min(0).max(100),
  gradePoint: z.number().finite().min(0).max(10),
  isPassing: z.boolean(),
});

export const gradeProfileSchema = z.object({
  gradeProfileId: z.string().min(1).max(80),
  profileName: z.string().min(1).max(120),
  version: z.string().min(1).max(40),
  mode: z.enum(['none', 'verified', 'provisional']),
  status: z.enum(['verified', 'provisional', 'needs_confirmation']),
  effectiveAcademicYear: z.string().max(40),
  roundingPolicy: z.enum(['none', 'nearest_integer', 'ceil_integer', 'two_decimals']),
  boundaryPolicy: z.enum(['lower_inclusive', 'both_inclusive_closed_top']),
  grades: z.array(gradeScaleEntrySchema).max(30),
  sourceNote: z.string().max(500),
});

export const manualGradeEntrySchema = z.object({
  courseId: z.string().min(1).max(100),
  mode: z.enum(['from_score', 'manual_grade_point']),
  gradePoint: z.number().finite().min(0).max(10).nullable(),
  letterLabel: z.string().max(20).optional(),
});

export const semesterCourseGradeRecordSchema = z.object({
  recordId: z.string().min(1).max(100),
  courseId: z.string().max(100).optional(),
  courseCode: z.string().min(1).max(40),
  title: z.string().min(1).max(160),
  credits: z.number().finite().min(0).max(30).nullable(),
  creditType: z.enum(['graded', 'non_credit']),
  status: z.enum(['completed', 'projected', 'incomplete']),
  gradePoint: z.number().finite().min(0).max(10).nullable(),
  letterLabel: z.string().max(20).optional(),
  isPassing: z.boolean().optional(),
  attemptGroupId: z.string().max(100).optional(),
  attemptNumber: z.number().int().positive().max(20).optional(),
  source: z.enum(['marks_predictor', 'manual', 'imported']),
});

export const semesterRecordSchema = z.object({
  semesterRecordId: z.string().min(1).max(100),
  semesterId: z.string().min(1).max(100),
  label: z.string().min(1).max(120),
  academicYear: z.string().max(40),
  schemeVersion: z.string().max(40),
  status: z.enum(['completed', 'projected', 'incomplete']),
  courses: z.array(semesterCourseGradeRecordSchema).max(40),
});

export const savedScenarioSchema = z.object({
  scenarioId: z.string().min(1).max(100),
  name: z.string().min(1).max(120),
  label: z.enum(['conservative', 'expected', 'optimistic', 'custom']),
  courseId: z.string().min(1).max(100),
  semesterId: z.string().min(1).max(100),
  schemeId: z.string().min(1).max(100),
  schemeVersion: z.string().max(40),
  gradeProfileId: z.string().max(100),
  gradeProfileVersion: z.string().max(40),
  assessmentState: courseAssessmentStateSchema,
  updatedAt: z.string().max(60),
});

export const studentWorkspaceSchema = z.object({
  formatVersion: z.number().int().positive(),
  workspaceId: z.string().min(1).max(100),
  selectedProgrammeId: z.string().min(1).max(60),
  selectedSchemeId: z.string().min(1).max(80),
  selectedSchemeVersion: z.string().max(40),
  selectedSemesterId: z.string().min(1).max(60),
  selectedGradeProfileId: z.string().min(1).max(80),
  courseProfileOverrides: z.record(z.string(), z.string()),
  courseAssessments: z.record(z.string(), courseAssessmentStateSchema),
  manualCourseGrades: z.record(z.string(), manualGradeEntrySchema),
  semesterRecords: z.record(z.string(), semesterRecordSchema),
  savedScenarios: z.array(savedScenarioSchema).max(100),
  customGradeProfile: gradeProfileSchema.nullable(),
  policies: z.object({
    absentPolicy: absentPolicySchema,
    failedCoursePolicy: failedCoursePolicySchema,
    repeatCoursePolicy: repeatCoursePolicySchema,
    seeEligibilityEnabled: z.boolean(),
  }),
  displayPreferences: z.object({
    decimalPlaces: z.number().int().min(1).max(4),
    showProvisionalWarnings: z.boolean(),
  }),
  isDemoMode: z.boolean(),
  lastUpdated: z.string().max(60),
});
