import { CheckCircle2, FileSpreadsheet, Upload, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useWorkspace } from '../../app/WorkspaceContext';
import { AlertBanner } from '../../components/ui/AlertBanner';
import { Badge } from '../../components/ui/Badge';
import { parseLmsCsv } from '../../services/lms-import/csv-importer';

interface LmsImportModalProps {
  open: boolean;
  onClose: () => void;
  onApplied?: () => void;
}

export function LmsImportModal({ open, onClose, onApplied }: LmsImportModalProps) {
  const { scheme, applyLmsImportRows } = useWorkspace();
  const [csvText, setCsvText] = useState('');
  const [appliedCount, setAppliedCount] = useState<number | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    setAppliedCount(null);
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const parsed = useMemo(() => {
    if (!csvText.trim()) return null;
    return parseLmsCsv(csvText, scheme.courses);
  }, [csvText, scheme.courses]);

  if (!open) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    setAppliedCount(null);
    e.target.value = '';
  };

  const handleApply = () => {
    if (!parsed || parsed.matchedCount === 0) return;
    applyLmsImportRows(parsed.rows);
    setAppliedCount(parsed.matchedCount);
    onApplied?.();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lms-import-title"
    >
      <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden overscroll-contain rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--border-default)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-[var(--accent-primary)]" aria-hidden="true" />
            <h2 id="lms-import-title" className="text-base font-semibold text-[var(--ink-primary)]">
              Import LMS Results CSV
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            aria-label="Close LMS import dialog"
            onClick={onClose}
            className="rounded-md p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <AlertBanner tone="info" title="How to download & upload from the Ugsot Exam App">
            <ol className="mt-1 list-decimal space-y-0.5 pl-4">
              <li>Open the <strong>Ugsot Exam App</strong> on your Mac.</li>
              <li>Go to <strong>History</strong>.</li>
              <li>Download the <strong>CSV</strong> file from the <strong>top-right corner</strong>.</li>
              <li>Upload that <code>.csv</code> file (or paste it) below.</li>
            </ol>
          </AlertBanner>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)]">
              <Upload className="h-4 w-4" aria-hidden="true" />
              Choose LMS CSV File
              <input
                type="file"
                accept=".csv,text/csv,text/plain"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
            {csvText ? (
              <button
                type="button"
                onClick={() => setCsvText('')}
                className="min-h-10 rounded-[var(--radius-sm)] border border-[var(--border-default)] px-3 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                Clear
              </button>
            ) : null}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="lms-csv-paste" className="text-xs font-medium text-[var(--ink-secondary)]">
              Or paste exported CSV text
            </label>
            <textarea
              id="lms-csv-paste"
              rows={4}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={'Exam,Date,Duration,Score,Total,Integrity\n"Python Contest 3 SSAHE",7 Dec,117:15,84,100,FLAGGED…'}
              className="w-full rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-canvas)] p-2.5 font-mono text-xs text-[var(--ink-primary)]"
            />
          </div>

          {parsed?.error ? (
            <AlertBanner tone="danger" title="Could not read CSV" role="alert">
              {parsed.error}
            </AlertBanner>
          ) : null}

          {parsed && !parsed.error ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[var(--ink-primary)]">
                  Preview ({parsed.matchedCount} matched across {parsed.affectedCourseIds.length}{' '}
                  subject{parsed.affectedCourseIds.length === 1 ? '' : 's'})
                </p>
                {parsed.unmatchedCount > 0 ? (
                  <Badge tone="provisional">{parsed.unmatchedCount} skipped</Badge>
                ) : (
                  <Badge tone="confirmed">All rows matched</Badge>
                )}
              </div>

              <div
                className="max-h-56 overflow-x-auto overflow-y-auto rounded-[var(--radius-md)] border border-[var(--border-default)]"
                tabIndex={0}
                role="region"
                aria-label="LMS CSV import preview"
              >
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="sticky top-0 bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
                    <tr>
                      <th className="px-2.5 py-2 font-semibold">Subject</th>
                      <th className="px-2.5 py-2 font-semibold">Component</th>
                      <th className="px-2.5 py-2 font-semibold text-right">Score</th>
                      <th className="px-2.5 py-2 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsed.rows.map((row) => (
                      <tr
                        key={row.rowIndex}
                        className="border-t border-[var(--border-default)]"
                      >
                        <td className="px-2.5 py-2">
                          <div className="font-medium text-[var(--ink-primary)]">
                            {row.matchedCourseLabel ?? row.examTitle}
                          </div>
                          {row.matchedCourseLabel ? (
                            <div className="text-[11px] text-[var(--ink-muted)] truncate max-w-60">
                              {row.examTitle}
                            </div>
                          ) : null}
                        </td>
                        <td className="px-2.5 py-2">{row.matchedComponentLabel ?? '—'}</td>
                        <td className="px-2.5 py-2 text-right tabular-nums font-medium">
                          {row.score} / {row.total}
                        </td>
                        <td className="px-2.5 py-2">
                          {row.status === 'matched' ? (
                            <Badge tone="confirmed">Matched</Badge>
                          ) : (
                            <Badge tone="provisional">Skipped</Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] text-[var(--ink-muted)]">
                Scores populate directly into each subject’s assessment structure (including varying
                totals like 160/200). Attendance and quizzes remain editable afterward.
              </p>
            </div>
          ) : null}

          {appliedCount !== null ? (
            <AlertBanner tone="confirmed" title={`Imported ${appliedCount} assessment scores!`} />
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-default)] bg-[var(--bg-canvas)] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!parsed || parsed.matchedCount === 0}
            onClick={handleApply}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Apply {parsed?.matchedCount ?? 0} Scores
          </button>
        </div>
      </div>
    </div>
  );
}
