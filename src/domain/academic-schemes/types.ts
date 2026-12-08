export type VerificationStatus =
  | 'VERIFIED_FROM_SOURCE'
  | 'NEEDS_CONFIRMATION'
  | 'PROVISIONAL_ASSUMPTION'
  | 'NOT_IMPLEMENTED';

export type ProfileConfidenceStatus = 'verified' | 'provisional' | 'needs_confirmation';

export type CourseCreditType = 'graded' | 'non_credit';

export type CourseCategory =
  | 'ASC'
  | 'ESC'
  | 'ESCL'
  | 'PSC'
  | 'PSCL'
  | 'ETC'
  | 'HSC'
  | 'HSC_MNCC';

export interface Programme {
  programmeId: string;
  code: string;
  name: string;
  schemeId: string;
}

export interface Semester {
  semesterId: string;
  semesterNumber: number;
  label: string;
  academicYear: string;
  expectedGradedCredits: number;
  totalSchemeCieMarks: number;
  totalSchemeSeeMarks: number;
  totalSchemeMarks: number;
  sourceNote: string;
}

export interface Course {
  courseId: string;
  courseCode: string;
  alternateCodes?: string[];
  title: string;
  teachingDept: string;
  credits: number | null;
  creditType: CourseCreditType;
  courseCategory: CourseCategory;
  semesterId: string;
  schemeId: string;
  programmeIds: string[];
  defaultAssessmentProfileId: string;
  profileAssignmentStatus: ProfileConfidenceStatus;
  defaultGradeProfileId: string | null;
  verificationStatus: VerificationStatus;
  sourceNote: string;
  schemeCieMax: number;
  schemeSeeMax: number | null;
  hasClasses: boolean;
  hasLabAttendanceMerge?: boolean;
  mergedLabCode?: string;
  mergedLabTitle?: string;
}

export interface AcademicScheme {
  schemeId: string;
  schemeName: string;
  institutionName: string;
  collegeName: string;
  academicYear: string;
  effectiveFrom: string;
  totalSchemeCredits: number;
  version: string;
  sourceStatus: VerificationStatus;
  programmes: Programme[];
  semesters: Semester[];
  courses: Course[];
}
