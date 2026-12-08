import { Download, RotateCcw, Sparkles, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useWorkspace } from '../../app/WorkspaceContext';
import { AlertBanner } from '../../components/ui/AlertBanner';
import { Badge } from '../../components/ui/Badge';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { ASSESSMENT_PROFILES } from '../../data/assessment-profiles/profiles';
import {
  GRADE_PROFILES,
  GRADE_PROFILE_CUSTOM_ID,
  GRADE_PROFILE_PROVISIONAL_10PT_ID,
} from '../../data/grade-profiles/profiles';
import type { GradeProfile } from '../../domain/grades/types';
import { exportWorkspaceToJson, importWorkspaceFromJson } from '../../services/export-import/serializer';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const {
    workspace,
    scheme,
    activeProgramme,
    activeGradeProfile,
    getCourseProfile,
    setProgrammeId,
    setGradeProfileId,
    setCustomGradeProfile,
    setCourseProfileOverride,
    enableDemoMode,
    replaceWorkspace,
    resetAllLocalData,
  } = useWorkspace();

  const [showResetDialog, setShowResetDialog] = useState(false);
  const [importMessage, setImportMessage] = useState<{
    tone: 'confirmed' | 'danger';
    text: string;
  } | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    setImportMessage(null);
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !showResetDialog) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, showResetDialog]);

  if (!open) return null;

  const customSeed: GradeProfile =
    workspace.customGradeProfile ?? {
      ...GRADE_PROFILES.find((g) => g.gradeProfileId === GRADE_PROFILE_PROVISIONAL_10PT_ID)!,
      gradeProfileId: GRADE_PROFILE_CUSTOM_ID,
      profileName: 'Custom Editable Grade Scale',
      mode: 'provisional',
      status: 'provisional',
      sourceNote:
        'User-configured grade boundaries. Mark as verified only after confirming official SSAHE regulations.',
    };

  const handleExportJson = () => {
    const json = exportWorkspaceToJson(workspace);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gradeorbit-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportMessage(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importWorkspaceFromJson(text);
    if (!res.ok) {
      setImportMessage({ tone: 'danger', text: res.error });
    } else {
      replaceWorkspace(res.workspace);
      setImportMessage({ tone: 'confirmed', text: 'Workspace imported successfully.' });
    }
    e.target.value = '';
  };

  const updateCustomGradeRow = (index: number, minScore: number, maxScore: number, gp: number) => {
    const updatedGrades = customSeed.grades.map((g, idx) =>
      idx === index
        ? { ...g, minimumScore: minScore, maximumScore: maxScore, gradePoint: gp }
        : g
    );
    setCustomGradeProfile({ ...customSeed, grades: updatedGrades });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden overscroll-contain rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--border-default)] px-5 py-3.5">
          <div>
            <h2 id="settings-modal-title" className="text-base font-semibold text-[var(--ink-primary)]">
              Settings & Grade Scale
            </h2>
            <p className="text-xs text-[var(--ink-secondary)]">
              {scheme.institutionName} · Scheme v{scheme.version}
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            aria-label="Close settings dialog"
            onClick={onClose}
            className="rounded-md p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Programme */}
          <div className="flex flex-col gap-1">
            <label htmlFor="modal-programme" className="text-xs font-medium text-[var(--ink-secondary)]">
              Programme (Common IT BE 2026)
            </label>
            <select
              id="modal-programme"
              value={activeProgramme.programmeId}
              onChange={(e) => setProgrammeId(e.target.value)}
              className="min-h-10 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm"
            >
              {scheme.programmes.map((p) => (
                <option key={p.programmeId} value={p.programmeId}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Grade Scale */}
          <div className="space-y-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-canvas)] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="modal-grade-scale" className="text-xs font-semibold text-[var(--ink-primary)]">
                Grade Conversion Scale
              </label>
              <Badge tone={activeGradeProfile.mode === 'verified' ? 'confirmed' : 'provisional'}>
                {activeGradeProfile.mode === 'none'
                  ? 'No Official Scale'
                  : activeGradeProfile.mode === 'provisional'
                    ? 'Provisional Estimate'
                    : 'Verified'}
              </Badge>
            </div>
            <select
              id="modal-grade-scale"
              value={activeGradeProfile.gradeProfileId}
              onChange={(e) => {
                const val = e.target.value;
                if (val === GRADE_PROFILE_CUSTOM_ID) {
                  setCustomGradeProfile(customSeed);
                } else {
                  setGradeProfileId(val);
                }
              }}
              className="min-h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm"
            >
              {GRADE_PROFILES.map((gp) => (
                <option key={gp.gradeProfileId} value={gp.gradeProfileId}>
                  {gp.profileName}
                </option>
              ))}
              <option value={GRADE_PROFILE_CUSTOM_ID}>Custom Editable Grade Scale</option>
            </select>
            <p className="text-xs text-[var(--ink-secondary)]">{activeGradeProfile.sourceNote}</p>

            {activeGradeProfile.gradeProfileId === GRADE_PROFILE_CUSTOM_ID ? (
              <div className="mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label="Custom grade boundaries">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-default)] text-[var(--ink-secondary)]">
                      <th className="py-1.5 pr-2">Grade</th>
                      <th className="py-1.5 pr-2">Min</th>
                      <th className="py-1.5 pr-2">Max</th>
                      <th className="py-1.5">GP</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customSeed.grades.map((row, idx) => (
                      <tr key={row.label} className="border-b border-[var(--border-default)] last:border-b-0">
                        <td className="py-1 pr-2 font-semibold">{row.label}</td>
                        <td className="py-1 pr-2">
                          <input
                            aria-label={`Minimum score for ${row.label}`}
                            type="number"
                            min={0}
                            max={100}
                            value={row.minimumScore}
                            onChange={(e) =>
                              updateCustomGradeRow(idx, Number(e.target.value), row.maximumScore, row.gradePoint)
                            }
                            className="w-16 rounded border border-[var(--border-default)] bg-[var(--bg-surface)] px-1.5 py-1 tabular-nums"
                          />
                        </td>
                        <td className="py-1 pr-2">
                          <input
                            aria-label={`Maximum score for ${row.label}`}
                            type="number"
                            min={0}
                            max={100}
                            value={row.maximumScore}
                            onChange={(e) =>
                              updateCustomGradeRow(idx, row.minimumScore, Number(e.target.value), row.gradePoint)
                            }
                            className="w-16 rounded border border-[var(--border-default)] bg-[var(--bg-surface)] px-1.5 py-1 tabular-nums"
                          />
                        </td>
                        <td className="py-1">
                          <input
                            aria-label={`Grade point for ${row.label}`}
                            type="number"
                            min={0}
                            max={10}
                            step="0.5"
                            value={row.gradePoint}
                            onChange={(e) =>
                              updateCustomGradeRow(idx, row.minimumScore, row.maximumScore, Number(e.target.value))
                            }
                            className="w-16 rounded border border-[var(--border-default)] bg-[var(--bg-surface)] px-1.5 py-1 tabular-nums"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>

          {/* Course Profile Assignment */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[var(--ink-primary)]">
                Course Assessment Profiles (Provisional)
              </h3>
              <Badge tone="provisional">Profile A vs B</Badge>
            </div>
            <div
              className="max-h-48 overflow-y-auto overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border-default)]"
              tabIndex={0}
              role="region"
              aria-label="Course profile overrides"
            >
              <table className="w-full border-collapse text-left text-xs">
                <tbody>
                  {scheme.courses.map((course) => {
                    const prof = getCourseProfile(course);
                    return (
                      <tr key={course.courseId} className="border-b border-[var(--border-default)] last:border-b-0">
                        <td className="px-2.5 py-2 font-mono text-[11px]">{course.courseCode}</td>
                        <td className="px-2.5 py-2">{course.title}</td>
                        <td className="px-2.5 py-2">
                          <select
                            aria-label={`Assessment profile for ${course.title}`}
                            value={prof.profileId}
                            onChange={(e) => setCourseProfileOverride(course.courseId, e.target.value)}
                            className="w-full max-w-52 rounded border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 py-1 text-xs"
                          >
                            {ASSESSMENT_PROFILES.map((ap) => (
                              <option key={ap.profileId} value={ap.profileId}>
                                {ap.profileName}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Data Management */}
          <div className="space-y-2.5 border-t border-[var(--border-default)] pt-4">
            <h3 className="text-xs font-semibold text-[var(--ink-primary)]">
              Backup, Demo & Reset
            </h3>
            {importMessage ? (
              <AlertBanner
                tone={importMessage.tone}
                title={importMessage.text}
                role={importMessage.tone === 'danger' ? 'alert' : 'status'}
              />
            ) : null}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export JSON
              </button>
              <label className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Import JSON
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportJson}
                  className="sr-only"
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  enableDemoMode();
                  onClose();
                }}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-sm)] border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Load Sample Demo
              </button>
              <button
                type="button"
                onClick={() => setShowResetDialog(true)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--status-danger-ink)] hover:bg-red-100"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset All Data
              </button>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={showResetDialog}
        title="Reset all local GradeOrbit data?"
        description="This permanently clears your saved marks, SGPA overrides, and custom semesters from this browser."
        confirmLabel="Erase Local Data"
        destructive
        onCancel={() => setShowResetDialog(false)}
        onConfirm={() => {
          resetAllLocalData();
          setShowResetDialog(false);
        }}
      />
    </div>
  );
}
