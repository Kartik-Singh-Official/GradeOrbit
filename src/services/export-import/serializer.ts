import { z } from 'zod';
import type { CgpaResult } from '../../engine/cgpa';
import type { SgpaResult } from '../../engine/sgpa';
import type { StudentWorkspace } from '../../domain/scenarios/types';
import { MAX_IMPORT_BYTES, studentWorkspaceSchema, WORKSPACE_FORMAT_VERSION } from '../persistence/schema';

const exportEnvelopeSchema = z.object({
  app: z.literal('GradeOrbit'),
  formatVersion: z.number().int().positive(),
  exportedAt: z.string(),
  workspace: studentWorkspaceSchema,
});

export function exportWorkspaceToJson(workspace: StudentWorkspace): string {
  const envelope = {
    app: 'GradeOrbit' as const,
    formatVersion: WORKSPACE_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    workspace,
  };
  return JSON.stringify(envelope, null, 2);
}

export function importWorkspaceFromJson(
  jsonText: string
): { ok: true; workspace: StudentWorkspace } | { ok: false; error: string } {
  if (!jsonText || !jsonText.trim()) {
    return { ok: false, error: 'Import file is empty.' };
  }

  if (jsonText.length > MAX_IMPORT_BYTES) {
    return {
      ok: false,
      error: `Import file exceeds maximum allowed size (${Math.round(MAX_IMPORT_BYTES / 1000)} KB).`,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax. Select a valid GradeOrbit JSON export file.' };
  }

  const envelopeCheck = exportEnvelopeSchema.safeParse(parsed);
  if (envelopeCheck.success) {
    return {
      ok: true,
      workspace: {
        ...envelopeCheck.data.workspace,
        isDemoMode: false,
        lastUpdated: new Date().toISOString(),
      },
    };
  }

  // Fallback: raw workspace object without envelope
  const directCheck = studentWorkspaceSchema.safeParse(parsed);
  if (directCheck.success) {
    return {
      ok: true,
      workspace: {
        ...directCheck.data,
        isDemoMode: false,
        lastUpdated: new Date().toISOString(),
      },
    };
  }

  return {
    ok: false,
    error: 'The selected JSON file does not match the GradeOrbit workspace schema.',
  };
}

function csvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  // Guard against spreadsheet formula injection
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportSemesterSummaryToCsv(
  semesterLabel: string,
  sgpaResult: SgpaResult,
  cgpaResult?: CgpaResult
): string {
  const headers = [
    'Semester',
    'Course Code',
    'Course Title',
    'Credit Type',
    'Credits',
    'Status',
    'Grade Point',
    'Weighted Points',
    'Notes',
  ];

  const rows = sgpaResult.courseDetails.map((detail) => [
    semesterLabel,
    detail.record.courseCode,
    detail.record.title,
    detail.record.creditType === 'non_credit' ? 'PP (Non-Credit)' : 'Graded',
    detail.record.credits ?? 'PP',
    detail.record.status,
    detail.record.gradePoint ?? '',
    detail.weightedPoints !== null ? detail.weightedPoints.toFixed(2) : '',
    detail.exclusionReason ?? 'Included in confirmed SGPA',
  ]);

  rows.push([
    semesterLabel,
    'SUMMARY',
    'Confirmed SGPA / Projected SGPA',
    'Summary',
    String(sgpaResult.projectedCredits),
    'Estimate',
    sgpaResult.projectedSgpa !== null ? sgpaResult.projectedSgpa.toFixed(2) : 'N/A',
    sgpaResult.projectedWeightedPoints.toFixed(2),
    `Confirmed SGPA: ${sgpaResult.confirmedSgpa !== null ? sgpaResult.confirmedSgpa.toFixed(2) : 'N/A'}`,
  ]);

  if (cgpaResult) {
    rows.push([
      'Cumulative',
      'CGPA',
      'Cumulative Credit-Weighted CGPA',
      'Summary',
      String(cgpaResult.projectedCredits),
      'Estimate',
      cgpaResult.projectedCgpa !== null ? cgpaResult.projectedCgpa.toFixed(2) : 'N/A',
      cgpaResult.projectedWeightedPoints.toFixed(2),
      `Confirmed CGPA: ${cgpaResult.confirmedCgpa !== null ? cgpaResult.confirmedCgpa.toFixed(2) : 'N/A'}`,
    ]);
  }

  return [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\n');
}
