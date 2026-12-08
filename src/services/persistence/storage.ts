import { GRADE_PROFILE_NONE_ID } from '../../data/grade-profiles/profiles';
import { SSAHE_BE_2026_SCHEME, SSAHE_BE_2026_SCHEME_ID } from '../../data/schemes/ssahe-be-2026';
import type { StudentWorkspace } from '../../domain/scenarios/types';
import { studentWorkspaceSchema, WORKSPACE_FORMAT_VERSION } from './schema';

export const WORKSPACE_STORAGE_KEY = 'gradeorbit.workspace.v1';

function generateLocalWorkspaceId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `go-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `go-${Math.random().toString(36).slice(2, 10)}`;
}

export function createDefaultWorkspace(): StudentWorkspace {
  return {
    formatVersion: WORKSPACE_FORMAT_VERSION,
    workspaceId: generateLocalWorkspaceId(),
    selectedProgrammeId: 'cse',
    selectedSchemeId: SSAHE_BE_2026_SCHEME_ID,
    selectedSchemeVersion: SSAHE_BE_2026_SCHEME.version,
    selectedSemesterId: 'sem-1',
    selectedGradeProfileId: GRADE_PROFILE_NONE_ID,
    courseProfileOverrides: {},
    courseAssessments: {},
    manualCourseGrades: {},
    semesterRecords: {},
    savedScenarios: [],
    customGradeProfile: null,
    policies: {
      absentPolicy: 'zero',
      failedCoursePolicy: 'include_zero_in_gpa',
      repeatCoursePolicy: 'latest_attempt_replaces',
      seeEligibilityEnabled: true,
    },
    displayPreferences: {
      decimalPlaces: 2,
      showProvisionalWarnings: true,
    },
    isDemoMode: false,
    lastUpdated: new Date().toISOString(),
  };
}

export interface LoadWorkspaceResult {
  workspace: StudentWorkspace;
  warning: string | null;
  storageAvailable: boolean;
  corruptedRawBackup: string | null;
}

export function loadWorkspace(storage: Storage | null = typeof window !== 'undefined' ? window.localStorage : null): LoadWorkspaceResult {
  if (!storage) {
    return {
      workspace: createDefaultWorkspace(),
      warning: 'Browser local storage is unavailable. Changes apply for this session only.',
      storageAvailable: false,
      corruptedRawBackup: null,
    };
  }

  let raw: string | null = null;
  try {
    raw = storage.getItem(WORKSPACE_STORAGE_KEY);
  } catch {
    return {
      workspace: createDefaultWorkspace(),
      warning: 'Could not access browser storage (blocked or restricted). Using in-memory session.',
      storageAvailable: false,
      corruptedRawBackup: null,
    };
  }

  if (!raw) {
    return {
      workspace: createDefaultWorkspace(),
      warning: null,
      storageAvailable: true,
      corruptedRawBackup: null,
    };
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    const result = studentWorkspaceSchema.safeParse(parsed);
    if (!result.success) {
      return {
        workspace: createDefaultWorkspace(),
        warning:
          'Saved local data did not match the expected GradeOrbit schema. A fresh workspace was started, and your raw backup is preserved below for export.',
        storageAvailable: true,
        corruptedRawBackup: raw,
      };
    }

    const loaded = result.data;
    let migrationWarning: string | null = null;
    if (loaded.selectedSchemeVersion !== SSAHE_BE_2026_SCHEME.version) {
      migrationWarning = `Your saved workspace was created under scheme version ${loaded.selectedSchemeVersion} (current: ${SSAHE_BE_2026_SCHEME.version}). Review your course profiles before relying on estimates.`;
    }

    return {
      workspace: loaded,
      warning: migrationWarning,
      storageAvailable: true,
      corruptedRawBackup: null,
    };
  } catch {
    return {
      workspace: createDefaultWorkspace(),
      warning:
        'Saved local data could not be parsed as valid JSON. A clean workspace was loaded while preserving the raw payload for inspection.',
      storageAvailable: true,
      corruptedRawBackup: raw,
    };
  }
}

export function saveWorkspace(
  workspace: StudentWorkspace,
  storage: Storage | null = typeof window !== 'undefined' ? window.localStorage : null
): { ok: boolean; error: string | null } {
  if (!storage) {
    return { ok: false, error: 'Local storage is unavailable in this environment.' };
  }
  try {
    const payload: StudentWorkspace = {
      ...workspace,
      lastUpdated: new Date().toISOString(),
    };
    storage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(payload));
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error: 'Unable to save to browser storage (quota exceeded or storage disabled). Export a JSON backup.',
    };
  }
}

export function clearWorkspaceStorage(
  storage: Storage | null = typeof window !== 'undefined' ? window.localStorage : null
): void {
  try {
    storage?.removeItem(WORKSPACE_STORAGE_KEY);
  } catch {
    // ignore
  }
}
