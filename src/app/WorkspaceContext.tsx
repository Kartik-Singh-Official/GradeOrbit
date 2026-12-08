import type { User } from '@supabase/supabase-js';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  ASSESSMENT_PROFILES,
  getAssessmentProfileById,
} from '../data/assessment-profiles/profiles';
import { getGradeProfileById } from '../data/grade-profiles/profiles';
import { getSchemeById } from '../data/schemes/ssahe-be-2026';
import type { AcademicScheme, Course, Programme, Semester } from '../domain/academic-schemes/types';
import type { AssessmentProfile, CourseAssessmentState } from '../domain/assessments/types';
import type { SemesterCourseGradeRecord, SemesterRecord } from '../domain/gpa/types';
import type { GradeProfile, ManualGradeEntry } from '../domain/grades/types';
import type { StudentPolicies, StudentWorkspace } from '../domain/scenarios/types';
import { calculateCgpa, type CgpaResult } from '../engine/cgpa';
import { createEmptyCourseAssessmentState } from '../engine/defaults';
import { convertScoreToGrade, type GradeConversionResult } from '../engine/grade-conversion';
import { calculateSgpa, type SgpaResult } from '../engine/sgpa';
import { evaluateCourseAssessment, type CourseAssessmentResult } from '../engine/weighted-score';
import { createDemoWorkspace } from '../services/demo/demo-data';
import {
  applyParsedLmsRowsToWorkspace,
  type ParsedLmsRow,
} from '../services/lms-import/csv-importer';
import {
  clearWorkspaceStorage,
  createDefaultWorkspace,
  loadWorkspace,
  saveWorkspace,
} from '../services/persistence/storage';
import { getSupabaseClient, isSupabaseConfigured } from '../services/supabase/client';
import {
  fetchRemoteWorkspace,
  saveRemoteWorkspace,
  signInWithEmailPassword,
  signOutSupabase,
  signUpWithEmailPassword,
  type AuthActionResult,
} from '../services/supabase/sync';

export type NavRoute = 'marks' | 'sgpa' | 'cgpa';
export type SyncStatus = 'local_only' | 'syncing' | 'synced' | 'error';

export interface DerivedCourseRow {
  course: Course;
  profile: AssessmentProfile;
  assessmentState: CourseAssessmentState;
  assessmentResult: CourseAssessmentResult;
  hasEnteredMarks: boolean;
  effectiveScore: number;
  gradeConversion: GradeConversionResult;
  manualOverride: ManualGradeEntry | undefined;
  gradeRecord: SemesterCourseGradeRecord;
}

export interface DerivedSemesterSummary {
  semester: Semester;
  courseRows: DerivedCourseRow[];
  sgpaResult: SgpaResult;
  semesterRecord: SemesterRecord;
  coursesWithDataCount: number;
}

interface WorkspaceContextValue {
  workspace: StudentWorkspace;
  scheme: AcademicScheme;
  activeProgramme: Programme;
  activeSemester: Semester;
  semesterCourses: Course[];
  activeGradeProfile: GradeProfile;
  storageWarning: string | null;
  corruptedRawBackup: string | null;
  dismissStorageWarning: () => void;

  // Derived Marks -> SGPA -> CGPA pipeline
  getCourseProfile: (course: Course) => AssessmentProfile;
  getCourseAssessmentState: (course: Course) => CourseAssessmentState;
  getDerivedSemesterSummary: (semesterId: string) => DerivedSemesterSummary;
  activeSemesterSummary: DerivedSemesterSummary;
  liveSchemeSemesters: DerivedSemesterSummary[];
  combinedCgpaResult: CgpaResult;

  // Supabase Auth & Sync
  supabaseConfigured: boolean;
  authUser: User | null;
  syncStatus: SyncStatus;
  syncError: string | null;
  lastSyncedAt: string | null;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signUp: (email: string, password: string) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
  syncNow: () => Promise<void>;

  // Actions
  setProgrammeId: (programmeId: string) => void;
  setSemesterId: (semesterId: string) => void;
  setGradeProfileId: (gradeProfileId: string) => void;
  setCustomGradeProfile: (profile: GradeProfile) => void;
  setCourseProfileOverride: (courseId: string, profileId: string) => void;
  updateCourseAssessment: (courseId: string, state: CourseAssessmentState) => void;
  clearCourseAssessment: (course: Course) => void;
  updateManualCourseGrade: (courseId: string, entry: ManualGradeEntry) => void;
  applyLmsImportRows: (rows: ParsedLmsRow[]) => void;
  upsertCustomSemesterRecord: (record: SemesterRecord) => void;
  deleteCustomSemesterRecord: (semesterRecordId: string) => void;
  updatePolicies: (patch: Partial<StudentPolicies>) => void;
  updateDisplayPreferences: (patch: Partial<StudentWorkspace['displayPreferences']>) => void;
  enableDemoMode: () => void;
  replaceWorkspace: (next: StudentWorkspace) => void;
  resetAllLocalData: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function hasUserEnteredData(ws: StudentWorkspace): boolean {
  return (
    Object.keys(ws.courseAssessments).length > 0 ||
    Object.keys(ws.manualCourseGrades).length > 0 ||
    Object.keys(ws.semesterRecords).length > 0
  );
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [initialLoad] = useState(() => loadWorkspace());
  const [workspace, setWorkspace] = useState<StudentWorkspace>(initialLoad.workspace);
  const [storageWarning, setStorageWarning] = useState<string | null>(initialLoad.warning);
  const [corruptedRawBackup] = useState<string | null>(initialLoad.corruptedRawBackup);

  const supabaseConfigured = isSupabaseConfigured();
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local_only');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const skipNextCloudPushRef = useRef(false);

  // Persist locally on every workspace change
  useEffect(() => {
    const res = saveWorkspace(workspace);
    if (!res.ok && res.error) {
      setStorageWarning(res.error);
    }
  }, [workspace]);

  // Listen for Supabase auth changes
  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) return;

    let mounted = true;
    client.auth.getUser().then(({ data }) => {
      if (mounted) {
        setAuthUser(data.user ?? null);
      }
    });

    const { data: subscription } = client.auth.onAuthStateChange((_event, session) => {
      setAuthUser(session?.user ?? null);
      if (!session?.user) {
        setSyncStatus('local_only');
        setSyncError(null);
      }
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  // Sync on login: pull remote if newer or if local is empty; otherwise push local up
  useEffect(() => {
    if (!authUser) return;
    let cancelled = false;

    const initialSync = async () => {
      setSyncStatus('syncing');
      setSyncError(null);
      const remote = await fetchRemoteWorkspace(authUser.id);
      if (cancelled) return;

      if (remote.error) {
        setSyncStatus('error');
        setSyncError(remote.error);
        return;
      }

      if (remote.workspace) {
        const localEmpty = !hasUserEnteredData(workspace);
        const remoteTime = new Date(remote.workspace.lastUpdated).getTime();
        const localTime = new Date(workspace.lastUpdated).getTime();

        if (localEmpty || remoteTime > localTime) {
          skipNextCloudPushRef.current = true;
          setWorkspace(remote.workspace);
          setSyncStatus('synced');
          setLastSyncedAt(remote.updatedAt ?? new Date().toISOString());
          return;
        }
      }

      // Local is newer or remote doesn't exist yet -> push local to Supabase
      const push = await saveRemoteWorkspace(authUser.id, workspace);
      if (cancelled) return;
      if (!push.ok && push.error) {
        setSyncStatus('error');
        setSyncError(push.error);
      } else {
        setSyncStatus('synced');
        setLastSyncedAt(new Date().toISOString());
      }
    };

    void initialSync();
    return () => {
      cancelled = true;
    };
    // Only trigger initial pull/push when authUser changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUser?.id]);

  // Debounced push to Supabase when workspace edits occur while logged in
  useEffect(() => {
    if (!authUser || !supabaseConfigured) return;
    if (skipNextCloudPushRef.current) {
      skipNextCloudPushRef.current = false;
      return;
    }

    setSyncStatus('syncing');
    const timer = window.setTimeout(async () => {
      const res = await saveRemoteWorkspace(authUser.id, workspace);
      if (!res.ok && res.error) {
        setSyncStatus('error');
        setSyncError(res.error);
      } else {
        setSyncStatus('synced');
        setSyncError(null);
        setLastSyncedAt(new Date().toISOString());
      }
    }, 650);

    return () => window.clearTimeout(timer);
  }, [authUser, supabaseConfigured, workspace]);

  const scheme = useMemo(
    () => getSchemeById(workspace.selectedSchemeId),
    [workspace.selectedSchemeId]
  );

  const activeProgramme = useMemo(
    () =>
      scheme.programmes.find((p) => p.programmeId === workspace.selectedProgrammeId) ??
      scheme.programmes[0]!,
    [scheme, workspace.selectedProgrammeId]
  );

  const activeSemester = useMemo(
    () =>
      scheme.semesters.find((s) => s.semesterId === workspace.selectedSemesterId) ??
      scheme.semesters[0]!,
    [scheme, workspace.selectedSemesterId]
  );

  const semesterCourses = useMemo(
    () =>
      scheme.courses.filter(
        (c) =>
          c.semesterId === activeSemester.semesterId &&
          c.programmeIds.includes(activeProgramme.programmeId)
      ),
    [scheme, activeSemester.semesterId, activeProgramme.programmeId]
  );

  const activeGradeProfile = useMemo(
    () => getGradeProfileById(workspace.selectedGradeProfileId, workspace.customGradeProfile),
    [workspace.selectedGradeProfileId, workspace.customGradeProfile]
  );

  const getCourseProfile = useCallback(
    (course: Course): AssessmentProfile => {
      const overrideId = workspace.courseProfileOverrides[course.courseId];
      const profileId = overrideId ?? course.defaultAssessmentProfileId;
      return getAssessmentProfileById(profileId) ?? ASSESSMENT_PROFILES[0]!;
    },
    [workspace.courseProfileOverrides]
  );

  const getCourseAssessmentState = useCallback(
    (course: Course): CourseAssessmentState => {
      const profile = getCourseProfile(course);
      const existing = workspace.courseAssessments[course.courseId];
      if (existing && existing.assessmentProfileId === profile.profileId) {
        return existing;
      }
      return createEmptyCourseAssessmentState(
        course.courseId,
        profile,
        workspace.policies.absentPolicy
      );
    },
    [getCourseProfile, workspace.courseAssessments, workspace.policies.absentPolicy]
  );

  const getDerivedSemesterSummary = useCallback(
    (semesterId: string): DerivedSemesterSummary => {
      const semester =
        scheme.semesters.find((s) => s.semesterId === semesterId) ?? scheme.semesters[0]!;
      const courses = scheme.courses.filter(
        (c) =>
          c.semesterId === semester.semesterId &&
          c.programmeIds.includes(activeProgramme.programmeId)
      );

      let coursesWithDataCount = 0;

      const courseRows: DerivedCourseRow[] = courses.map((course) => {
        const profile = getCourseProfile(course);
        const assessmentState = getCourseAssessmentState(course);
        const assessmentResult = evaluateCourseAssessment(profile, assessmentState, {
          seeEligibilityEnabled: workspace.policies.seeEligibilityEnabled,
        });

        const hasEnteredMarks =
          assessmentResult.confirmedCount > 0 || assessmentResult.expectedCount > 0;
        // Use confirmed score when 100% finished; otherwise project using normalized pace out of 100
        const effectiveScore = assessmentResult.isFullyConfirmed
          ? assessmentResult.confirmedScore
          : (assessmentResult.normalizedProjectedScore ?? assessmentResult.projectedScore);
        const gradeConversion = convertScoreToGrade(
          hasEnteredMarks ? effectiveScore : null,
          activeGradeProfile
        );

        const manualOverride = workspace.manualCourseGrades[course.courseId];
        let gradePoint: number | null = null;
        let letterLabel: string | undefined;
        let isPassing: boolean | undefined;
        let source: SemesterCourseGradeRecord['source'] = 'marks_predictor';
        let status: SemesterCourseGradeRecord['status'] = 'incomplete';

        if (course.creditType === 'non_credit') {
          status = 'completed';
          gradePoint = null;
        } else if (
          manualOverride?.mode === 'manual_grade_point' &&
          manualOverride.gradePoint !== null
        ) {
          gradePoint = manualOverride.gradePoint;
          letterLabel = manualOverride.letterLabel;
          isPassing = manualOverride.gradePoint > 0;
          source = 'manual';
          status = 'completed';
          coursesWithDataCount += 1;
        } else if (hasEnteredMarks) {
          coursesWithDataCount += 1;
          if (gradeConversion.matchedGrade) {
            gradePoint = gradeConversion.matchedGrade.gradePoint;
            letterLabel = gradeConversion.matchedGrade.label;
            isPassing = gradeConversion.matchedGrade.isPassing;
            status = assessmentResult.isFullyConfirmed ? 'completed' : 'projected';
          }
        }

        const gradeRecord: SemesterCourseGradeRecord = {
          recordId: course.courseId,
          courseId: course.courseId,
          courseCode: course.courseCode,
          title: course.title,
          credits: course.credits,
          creditType: course.creditType,
          status,
          gradePoint,
          letterLabel,
          isPassing,
          source,
        };

        return {
          course,
          profile,
          assessmentState,
          assessmentResult,
          hasEnteredMarks,
          effectiveScore,
          gradeConversion,
          manualOverride,
          gradeRecord,
        };
      });

      const sgpaResult = calculateSgpa(
        courseRows.map((r) => r.gradeRecord),
        { failedCoursePolicy: workspace.policies.failedCoursePolicy }
      );

      const allComplete =
        sgpaResult.incompleteCount === 0 &&
        sgpaResult.confirmedCredits === sgpaResult.totalSchemeGradedCredits;

      const semesterRecord: SemesterRecord = {
        semesterRecordId: `live-${semester.semesterId}`,
        semesterId: semester.semesterId,
        label: semester.label,
        academicYear: semester.academicYear,
        schemeVersion: scheme.version,
        status: allComplete
          ? 'completed'
          : sgpaResult.projectedCredits > 0
            ? 'projected'
            : 'incomplete',
        courses: courseRows.map((r) => r.gradeRecord),
      };

      return {
        semester,
        courseRows,
        sgpaResult,
        semesterRecord,
        coursesWithDataCount,
      };
    },
    [
      scheme.semesters,
      scheme.courses,
      scheme.version,
      activeProgramme.programmeId,
      getCourseProfile,
      getCourseAssessmentState,
      workspace.policies.seeEligibilityEnabled,
      workspace.policies.failedCoursePolicy,
      workspace.manualCourseGrades,
      activeGradeProfile,
    ]
  );

  const liveSchemeSemesters = useMemo(
    () => scheme.semesters.map((sem) => getDerivedSemesterSummary(sem.semesterId)),
    [scheme.semesters, getDerivedSemesterSummary]
  );

  const activeSemesterSummary = useMemo(
    () =>
      liveSchemeSemesters.find((s) => s.semester.semesterId === activeSemester.semesterId) ??
      liveSchemeSemesters[0]!,
    [liveSchemeSemesters, activeSemester.semesterId]
  );

  const combinedCgpaResult = useMemo(() => {
    // Live scheme semesters that have any GPA entries + custom/prior semester records
    const liveRecords = liveSchemeSemesters
      .filter((s) => s.sgpaResult.projectedCredits > 0)
      .map((s) => s.semesterRecord);
    const liveSemIds = new Set(liveRecords.map((r) => r.semesterId));
    const customRecords = Object.values(workspace.semesterRecords).filter(
      (r) => !liveSemIds.has(r.semesterId)
    );

    return calculateCgpa([...liveRecords, ...customRecords], {
      failedCoursePolicy: workspace.policies.failedCoursePolicy,
      repeatCoursePolicy: workspace.policies.repeatCoursePolicy,
    });
  }, [
    liveSchemeSemesters,
    workspace.semesterRecords,
    workspace.policies.failedCoursePolicy,
    workspace.policies.repeatCoursePolicy,
  ]);

  const setProgrammeId = useCallback((programmeId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      selectedProgrammeId: programmeId,
      isDemoMode: false,
    }));
  }, []);

  const setSemesterId = useCallback((semesterId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      selectedSemesterId: semesterId,
    }));
  }, []);

  const setGradeProfileId = useCallback((gradeProfileId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      selectedGradeProfileId: gradeProfileId,
    }));
  }, []);

  const setCustomGradeProfile = useCallback((profile: GradeProfile) => {
    setWorkspace((prev) => ({
      ...prev,
      customGradeProfile: profile,
      selectedGradeProfileId: profile.gradeProfileId,
    }));
  }, []);

  const setCourseProfileOverride = useCallback((courseId: string, profileId: string) => {
    const profile = getAssessmentProfileById(profileId);
    if (!profile) return;
    setWorkspace((prev) => ({
      ...prev,
      courseProfileOverrides: {
        ...prev.courseProfileOverrides,
        [courseId]: profileId,
      },
      courseAssessments: {
        ...prev.courseAssessments,
        [courseId]: createEmptyCourseAssessmentState(
          courseId,
          profile,
          prev.policies.absentPolicy
        ),
      },
    }));
  }, []);

  const updateCourseAssessment = useCallback((courseId: string, state: CourseAssessmentState) => {
    setWorkspace((prev) => ({
      ...prev,
      isDemoMode: false,
      courseAssessments: {
        ...prev.courseAssessments,
        [courseId]: state,
      },
    }));
  }, []);

  const clearCourseAssessment = useCallback(
    (course: Course) => {
      const profile = getCourseProfile(course);
      setWorkspace((prev) => ({
        ...prev,
        courseAssessments: {
          ...prev.courseAssessments,
          [course.courseId]: createEmptyCourseAssessmentState(
            course.courseId,
            profile,
            prev.policies.absentPolicy
          ),
        },
      }));
    },
    [getCourseProfile]
  );

  const updateManualCourseGrade = useCallback((courseId: string, entry: ManualGradeEntry) => {
    setWorkspace((prev) => ({
      ...prev,
      isDemoMode: false,
      manualCourseGrades: {
        ...prev.manualCourseGrades,
        [courseId]: entry,
      },
    }));
  }, []);

  const applyLmsImportRows = useCallback((rows: ParsedLmsRow[]) => {
    setWorkspace((prev) => applyParsedLmsRowsToWorkspace(prev, rows));
  }, []);

  const upsertCustomSemesterRecord = useCallback((record: SemesterRecord) => {
    setWorkspace((prev) => ({
      ...prev,
      isDemoMode: false,
      semesterRecords: {
        ...prev.semesterRecords,
        [record.semesterRecordId]: record,
      },
    }));
  }, []);

  const deleteCustomSemesterRecord = useCallback((semesterRecordId: string) => {
    setWorkspace((prev) => {
      const next = { ...prev.semesterRecords };
      delete next[semesterRecordId];
      return { ...prev, semesterRecords: next };
    });
  }, []);

  const updatePolicies = useCallback((patch: Partial<StudentPolicies>) => {
    setWorkspace((prev) => {
      const nextPolicies = { ...prev.policies, ...patch };
      const updatedAssessments: Record<string, CourseAssessmentState> = {};
      for (const [cid, st] of Object.entries(prev.courseAssessments)) {
        updatedAssessments[cid] = { ...st, absentPolicy: nextPolicies.absentPolicy };
      }
      return {
        ...prev,
        policies: nextPolicies,
        courseAssessments: updatedAssessments,
      };
    });
  }, []);

  const updateDisplayPreferences = useCallback(
    (patch: Partial<StudentWorkspace['displayPreferences']>) => {
      setWorkspace((prev) => ({
        ...prev,
        displayPreferences: { ...prev.displayPreferences, ...patch },
      }));
    },
    []
  );

  const enableDemoMode = useCallback(() => {
    setWorkspace(createDemoWorkspace());
  }, []);

  const replaceWorkspace = useCallback((next: StudentWorkspace) => {
    setWorkspace(next);
    setStorageWarning(null);
  }, []);

  const resetAllLocalData = useCallback(() => {
    clearWorkspaceStorage();
    setWorkspace(createDefaultWorkspace());
    setStorageWarning(null);
  }, []);

  const dismissStorageWarning = useCallback(() => setStorageWarning(null), []);

  const signIn = useCallback(async (email: string, password: string) => {
    return signInWithEmailPassword(email, password);
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    return signUpWithEmailPassword(email, password);
  }, []);

  const signOut = useCallback(async () => {
    await signOutSupabase();
  }, []);

  const syncNow = useCallback(async () => {
    if (!authUser) return;
    setSyncStatus('syncing');
    const res = await saveRemoteWorkspace(authUser.id, workspace);
    if (!res.ok && res.error) {
      setSyncStatus('error');
      setSyncError(res.error);
    } else {
      setSyncStatus('synced');
      setSyncError(null);
      setLastSyncedAt(new Date().toISOString());
    }
  }, [authUser, workspace]);

  const value: WorkspaceContextValue = {
    workspace,
    scheme,
    activeProgramme,
    activeSemester,
    semesterCourses,
    activeGradeProfile,
    storageWarning,
    corruptedRawBackup,
    dismissStorageWarning,
    getCourseProfile,
    getCourseAssessmentState,
    getDerivedSemesterSummary,
    activeSemesterSummary,
    liveSchemeSemesters,
    combinedCgpaResult,
    supabaseConfigured,
    authUser,
    syncStatus,
    syncError,
    lastSyncedAt,
    signIn,
    signUp,
    signOut,
    syncNow,
    setProgrammeId,
    setSemesterId,
    setGradeProfileId,
    setCustomGradeProfile,
    setCourseProfileOverride,
    updateCourseAssessment,
    clearCourseAssessment,
    updateManualCourseGrade,
    applyLmsImportRows,
    upsertCustomSemesterRecord,
    deleteCustomSemesterRecord,
    updatePolicies,
    updateDisplayPreferences,
    enableDemoMode,
    replaceWorkspace,
    resetAllLocalData,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used inside WorkspaceProvider');
  }
  return ctx;
}
