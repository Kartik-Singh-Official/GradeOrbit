import type { AbsentPolicy, CourseAssessmentState } from '../assessments/types';
import type { FailedCoursePolicy, RepeatCoursePolicy, SemesterRecord } from '../gpa/types';
import type { GradeProfile, ManualGradeEntry } from '../grades/types';

export type ScenarioLabel = 'conservative' | 'expected' | 'optimistic' | 'custom';

export interface SavedScenario {
  scenarioId: string;
  name: string;
  label: ScenarioLabel;
  courseId: string;
  semesterId: string;
  schemeId: string;
  schemeVersion: string;
  gradeProfileId: string;
  gradeProfileVersion: string;
  assessmentState: CourseAssessmentState;
  updatedAt: string;
}

export interface StudentPolicies {
  absentPolicy: AbsentPolicy;
  failedCoursePolicy: FailedCoursePolicy;
  repeatCoursePolicy: RepeatCoursePolicy;
  seeEligibilityEnabled: boolean;
}

export interface DisplayPreferences {
  decimalPlaces: number;
  showProvisionalWarnings: boolean;
}

export interface StudentWorkspace {
  formatVersion: number;
  workspaceId: string;
  selectedProgrammeId: string;
  selectedSchemeId: string;
  selectedSchemeVersion: string;
  selectedSemesterId: string;
  selectedGradeProfileId: string;
  courseProfileOverrides: Record<string, string>;
  courseAssessments: Record<string, CourseAssessmentState>;
  manualCourseGrades: Record<string, ManualGradeEntry>;
  semesterRecords: Record<string, SemesterRecord>;
  savedScenarios: SavedScenario[];
  customGradeProfile: GradeProfile | null;
  policies: StudentPolicies;
  displayPreferences: DisplayPreferences;
  isDemoMode: boolean;
  lastUpdated: string;
}
