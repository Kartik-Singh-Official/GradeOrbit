import {
  getAssessmentProfileById,
  PROFILE_A_RELATIVE_SIX_ID,
} from '../../data/assessment-profiles/profiles';
import { getSchemeById } from '../../data/schemes/ssahe-be-2026';
import type { Course } from '../../domain/academic-schemes/types';
import type { CourseAssessmentState } from '../../domain/assessments/types';
import type { StudentWorkspace } from '../../domain/scenarios/types';
import { createEmptyCourseAssessmentState } from '../../engine/defaults';
import { MAX_IMPORT_BYTES } from '../persistence/schema';

export type LmsTargetComponent =
  | 'contest-1'
  | 'contest-2'
  | 'contest-3'
  | 'contest-4'
  | 'mid_sem'
  | 'end_sem'
  | 'lecture_lab_quiz'
  | 'post_class_quiz'
  | 'attendance';

export interface ParsedLmsRow {
  rowIndex: number;
  examTitle: string;
  dateLabel: string;
  durationLabel: string;
  score: number;
  total: number;
  integrity: string;
  matchedCourseId: string | null;
  matchedCourseLabel: string | null;
  matchedComponent: LmsTargetComponent | null;
  matchedComponentLabel: string | null;
  status: 'matched' | 'unmatched_course' | 'unmatched_component' | 'invalid_numbers';
  reason: string | null;
}

export interface LmsCsvParseSummary {
  rows: ParsedLmsRow[];
  matchedCount: number;
  unmatchedCount: number;
  affectedCourseIds: string[];
  error: string | null;
}

const COURSE_KEYWORD_ALIASES: Array<{ courseId: string; keywords: string[] }> = [
  // Semester 1
  {
    courseId: 'sem1-26ssma101',
    keywords: [
      '26ssma101',
      'discrete mathematical foundations',
      'engineering mathematics - 1',
      'engineering mathematics 1',
      'mathematics',
      'discrete math',
    ],
  },
  {
    courseId: 'sem1-26sscs102',
    keywords: ['26sscs102', '26sscs105', 'python programming foundations', 'python'],
  },
  {
    courseId: 'sem1-26sscs103',
    keywords: ['26sscs103', '26sscs106', 'web essentials', 'web-essentials-basics', 'web dev'],
  },
  {
    courseId: 'sem1-26sscs104',
    keywords: ['26sscs104', 'computer fundamentals'],
  },
  {
    courseId: 'sem1-26hsie107',
    keywords: ['26hsie107', 'industrial economics'],
  },
  {
    courseId: 'sem1-26hsck108',
    keywords: ['26hsck108', 'communication skills', 'technical communication'],
  },
  {
    courseId: 'sem1-26hsik109',
    keywords: ['26hsik109', 'indian knowledge system', 'iks'],
  },
  {
    courseId: 'sem1-26hsci110',
    keywords: ['26hsci110', '26hsc1110', 'constitution of india'],
  },
  // Semester 2
  {
    courseId: 'sem2-26ssma201',
    keywords: ['26ssma201', 'probability and statistics', 'probability & statistics'],
  },
  {
    courseId: 'sem2-26sscs202',
    keywords: ['26sscs202', '26sscs206', 'data structures and algorithms', 'data structures', 'dsa'],
  },
  {
    courseId: 'sem2-26sscs203',
    keywords: ['26sscs203', 'front end development', 'frontend development'],
  },
  {
    courseId: 'sem2-26sscs204',
    keywords: ['26sscs204', '26sscs207', 'java programming foundations', 'java'],
  },
  {
    courseId: 'sem2-26sset205',
    keywords: ['26sset205', 'generative ai for everyone', 'generative ai'],
  },
  {
    courseId: 'sem2-26sspbl208',
    keywords: ['26sspbl208', 'idea lab'],
  },
  {
    courseId: 'sem2-26hsen209',
    keywords: ['26hsen209', 'environmental studies'],
  },
];

const COMPONENT_LABELS: Record<LmsTargetComponent, string> = {
  'contest-1': 'Contest 1',
  'contest-2': 'Contest 2',
  'contest-3': 'Contest 3',
  'contest-4': 'Contest 4',
  mid_sem: 'Mid-Sem',
  end_sem: 'End-Sem',
  lecture_lab_quiz: 'Lecture / Lab Quiz',
  post_class_quiz: 'Post-Class Quiz',
  attendance: 'Attendance',
};

function parseCsvLines(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  const normalized = csvText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (normalized[i + 1] === '"') {
          currentField += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentField.trim());
      currentField = '';
    } else if (ch === '\n') {
      currentRow.push(currentField.trim());
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  currentRow.push(currentField.trim());
  if (currentRow.some((cell) => cell.length > 0)) {
    rows.push(currentRow);
  }

  return rows;
}

function matchCourseFromTitle(examTitle: string, courses: Course[]): Course | null {
  const lower = examTitle.toLowerCase();
  for (const alias of COURSE_KEYWORD_ALIASES) {
    if (alias.keywords.some((kw) => lower.includes(kw))) {
      const found = courses.find((c) => c.courseId === alias.courseId);
      if (found) return found;
    }
  }
  return null;
}

function matchComponentFromTitle(examTitle: string): LmsTargetComponent | null {
  const lower = examTitle.toLowerCase();
  if (/contest\s*[-·.]?\s*1\b/i.test(lower)) return 'contest-1';
  if (/contest\s*[-·.]?\s*2\b/i.test(lower)) return 'contest-2';
  if (/contest\s*[-·.]?\s*3\b/i.test(lower)) return 'contest-3';
  if (/contest\s*[-·.]?\s*4\b/i.test(lower)) return 'contest-4';
  if (/mid\s*[-–—]?\s*sem/i.test(lower)) return 'mid_sem';
  if (/end\s*[-–—]?\s*sem/i.test(lower)) return 'end_sem';
  if (/post\s*[-–—]?\s*class/i.test(lower)) return 'post_class_quiz';
  if (/quiz|coding/i.test(lower)) return 'lecture_lab_quiz';
  if (/attendance/i.test(lower)) return 'attendance';
  return null;
}

export function parseLmsCsv(csvText: string, courses: Course[]): LmsCsvParseSummary {
  if (!csvText || !csvText.trim()) {
    return {
      rows: [],
      matchedCount: 0,
      unmatchedCount: 0,
      affectedCourseIds: [],
      error: 'Upload or paste a non-empty CSV export from the Ugsot Exam App.',
    };
  }

  if (csvText.length > MAX_IMPORT_BYTES) {
    return {
      rows: [],
      matchedCount: 0,
      unmatchedCount: 0,
      affectedCourseIds: [],
      error: 'CSV file exceeds maximum allowed size (1.5 MB).',
    };
  }

  const grid = parseCsvLines(csvText);
  if (grid.length === 0) {
    return {
      rows: [],
      matchedCount: 0,
      unmatchedCount: 0,
      affectedCourseIds: [],
      error: 'No CSV rows found.',
    };
  }

  const firstRow = grid[0]!.map((h) => h.toLowerCase());
  const hasHeader =
    firstRow.includes('exam') ||
    firstRow.includes('score') ||
    firstRow.includes('total');

  const examIdx = hasHeader ? Math.max(0, firstRow.indexOf('exam')) : 0;
  const dateIdx = hasHeader ? firstRow.indexOf('date') : 1;
  const durationIdx = hasHeader ? firstRow.indexOf('duration') : 2;
  const scoreIdx = hasHeader ? firstRow.indexOf('score') : 3;
  const totalIdx = hasHeader ? firstRow.indexOf('total') : 4;
  const integrityIdx = hasHeader ? firstRow.indexOf('integrity') : 5;

  if (hasHeader && (scoreIdx === -1 || totalIdx === -1)) {
    return {
      rows: [],
      matchedCount: 0,
      unmatchedCount: 0,
      affectedCourseIds: [],
      error: 'CSV header must include Exam, Score, and Total columns.',
    };
  }

  const dataRows = hasHeader ? grid.slice(1) : grid;
  const parsedRows: ParsedLmsRow[] = [];
  const affectedCourseIds = new Set<string>();

  dataRows.forEach((cols, idx) => {
    const examTitle = cols[examIdx] ?? '';
    if (!examTitle) return;

    const dateLabel = dateIdx >= 0 ? (cols[dateIdx] ?? '') : '';
    const durationLabel = durationIdx >= 0 ? (cols[durationIdx] ?? '') : '';
    const score = Number(cols[scoreIdx >= 0 ? scoreIdx : 3]);
    const total = Number(cols[totalIdx >= 0 ? totalIdx : 4]);
    const integrity = integrityIdx >= 0 ? (cols[integrityIdx] ?? '') : '';

    if (!Number.isFinite(score) || !Number.isFinite(total) || total <= 0 || score < 0 || score > total) {
      parsedRows.push({
        rowIndex: idx + 1,
        examTitle,
        dateLabel,
        durationLabel,
        score: Number.isFinite(score) ? score : 0,
        total: Number.isFinite(total) ? total : 0,
        integrity,
        matchedCourseId: null,
        matchedCourseLabel: null,
        matchedComponent: null,
        matchedComponentLabel: null,
        status: 'invalid_numbers',
        reason: 'Invalid score or total marks.',
      });
      return;
    }

    const course = matchCourseFromTitle(examTitle, courses);
    if (!course) {
      parsedRows.push({
        rowIndex: idx + 1,
        examTitle,
        dateLabel,
        durationLabel,
        score,
        total,
        integrity,
        matchedCourseId: null,
        matchedCourseLabel: null,
        matchedComponent: null,
        matchedComponentLabel: null,
        status: 'unmatched_course',
        reason: 'Could not match exam name to a known course.',
      });
      return;
    }

    const component = matchComponentFromTitle(examTitle);
    if (!component) {
      parsedRows.push({
        rowIndex: idx + 1,
        examTitle,
        dateLabel,
        durationLabel,
        score,
        total,
        integrity,
        matchedCourseId: course.courseId,
        matchedCourseLabel: `${course.courseCode} — ${course.title}`,
        matchedComponent: null,
        matchedComponentLabel: null,
        status: 'unmatched_component',
        reason: 'Course matched, but assessment component (Contest / Mid-Sem / End-Sem / Quiz) was not recognized.',
      });
      return;
    }

    affectedCourseIds.add(course.courseId);
    parsedRows.push({
      rowIndex: idx + 1,
      examTitle,
      dateLabel,
      durationLabel,
      score,
      total,
      integrity,
      matchedCourseId: course.courseId,
      matchedCourseLabel: `${course.courseCode} — ${course.title}`,
      matchedComponent: component,
      matchedComponentLabel: COMPONENT_LABELS[component],
      status: 'matched',
      reason: null,
    });
  });

  const matchedCount = parsedRows.filter((r) => r.status === 'matched').length;

  return {
    rows: parsedRows,
    matchedCount,
    unmatchedCount: parsedRows.length - matchedCount,
    affectedCourseIds: Array.from(affectedCourseIds),
    error: null,
  };
}

export function applyParsedLmsRowsToWorkspace(
  workspace: StudentWorkspace,
  rows: ParsedLmsRow[]
): StudentWorkspace {
  const scheme = getSchemeById(workspace.selectedSchemeId);
  const nextOverrides = { ...workspace.courseProfileOverrides };
  const nextAssessments: Record<string, CourseAssessmentState> = {
    ...workspace.courseAssessments,
  };

  for (const row of rows) {
    if (row.status !== 'matched' || !row.matchedCourseId || !row.matchedComponent) {
      continue;
    }

    const courseId = row.matchedCourseId;
    const course = scheme.courses.find((c) => c.courseId === courseId);
    const desiredProfileId =
      nextOverrides[courseId] ??
      course?.defaultAssessmentProfileId ??
      PROFILE_A_RELATIVE_SIX_ID;
    let targetProfile = getAssessmentProfileById(desiredProfileId)!;

    // Only switch to Profile A if the course's current profile doesn't contain the imported component
    const hasComponent = row.matchedComponent.startsWith('contest-')
      ? targetProfile.components.some((c) => c.inputType === 'contest_best_three')
      : targetProfile.components.some((c) => c.componentId === row.matchedComponent);

    if (!hasComponent) {
      targetProfile = getAssessmentProfileById(PROFILE_A_RELATIVE_SIX_ID)!;
      nextOverrides[courseId] = PROFILE_A_RELATIVE_SIX_ID;
    }

    const existing =
      nextAssessments[courseId] &&
      nextAssessments[courseId]!.assessmentProfileId === targetProfile.profileId
        ? nextAssessments[courseId]!
        : createEmptyCourseAssessmentState(
            courseId,
            targetProfile,
            workspace.policies.absentPolicy
          );

    if (row.matchedComponent.startsWith('contest-')) {
      const nextContests = existing.contests.map((c) =>
        c.contestId === row.matchedComponent
          ? {
              ...c,
              status: 'completed' as const,
              marksObtained: row.score,
              maximumMarks: row.total,
            }
          : c
      );
      nextAssessments[courseId] = {
        ...existing,
        contests: nextContests,
      };
    } else {
      nextAssessments[courseId] = {
        ...existing,
        entries: {
          ...existing.entries,
          [row.matchedComponent]: {
            componentId: row.matchedComponent,
            status: 'completed',
            marksObtained: row.score,
            maximumMarks: row.total,
          },
        },
      };
    }
  }

  return {
    ...workspace,
    isDemoMode: false,
    courseProfileOverrides: nextOverrides,
    courseAssessments: nextAssessments,
    lastUpdated: new Date().toISOString(),
  };
}
