import type { ProfileConfidenceStatus, VerificationStatus } from '../academic-schemes/types';

export type AssessmentStatus =
  | 'not_entered'
  | 'upcoming'
  | 'expected'
  | 'completed'
  | 'absent'
  | 'exempt'
  | 'not_applicable';

export type AssessmentProfileType =
  | 'relative_six_component'
  | 'tech_comm_classes_no_endsem'
  | 'no_class_mid_end_cie'
  | 'no_class_cie_only'
  | 'cie_see_integrated'
  | 'cie_see_non_integrated'
  | 'cie_see_laboratory'
  | 'cie_only_100';

export type ComponentInputType = 'percentage_band' | 'raw_marks' | 'contest_best_three';

export type AbsentPolicy = 'zero' | 'exclude_from_completed';

export interface EligibilityRule {
  ruleId: string;
  label: string;
  minimumPercentage: number;
  applicableComponentIds: string[];
  status: VerificationStatus;
  note: string;
}

export interface AssessmentComponentDef {
  componentId: string;
  name: string;
  shortLabel: string;
  weight: number;
  defaultMaxMarks: number;
  inputType: ComponentInputType;
  minimumValue: number;
  maximumValue: number;
  statusOptions: AssessmentStatus[];
  selectionRule?: string;
  isRequired: boolean;
  categoryGroup: 'LECTURE_LAB' | 'POST_CLASS' | 'EXAMS' | 'CIE' | 'SEE';
}

export interface AssessmentProfile {
  profileId: string;
  profileName: string;
  profileType: AssessmentProfileType;
  version: string;
  status: ProfileConfidenceStatus;
  totalMaxScore: number;
  components: AssessmentComponentDef[];
  eligibilityRules: EligibilityRule[];
  notes: string;
  sourceNote: string;
}

export interface AssessmentEntry {
  componentId: string;
  status: AssessmentStatus;
  marksObtained: number | null;
  maximumMarks: number;
  /** Optional split for courses with merged lecture + lab attendance */
  lectureAttendancePct?: number | null;
  labAttendancePct?: number | null;
}

export interface ContestEntry {
  contestId: string;
  label: string;
  status: AssessmentStatus;
  marksObtained: number | null;
  maximumMarks: number;
}

export interface CourseAssessmentState {
  courseId: string;
  assessmentProfileId: string;
  entries: Record<string, AssessmentEntry>;
  contests: ContestEntry[];
  absentPolicy: AbsentPolicy;
}
