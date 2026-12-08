import { ArrowRight, Download, Edit3, RotateCcw } from 'lucide-react';
import { useWorkspace } from '../../app/WorkspaceContext';
import { AlertBanner } from '../../components/ui/AlertBanner';
import { Badge } from '../../components/ui/Badge';
import { GRADE_PROFILE_PROVISIONAL_10PT_ID } from '../../data/grade-profiles/profiles';
import { formatGpa, formatScore } from '../../engine/formatting';
import { exportSemesterSummaryToCsv } from '../../services/export-import/serializer';

interface SgpaCalculatorPageProps {
  onEditCourseMarks: (courseId: string) => void;
  onGoToCgpa: () => void;
}

export function SgpaCalculatorPage({ onEditCourseMarks, onGoToCgpa }: SgpaCalculatorPageProps) {
  const {
    workspace,
    scheme,
    activeSemester,
    activeGradeProfile,
    activeSemesterSummary,
    setSemesterId,
    setGradeProfileId,
    updateManualCourseGrade,
  } = useWorkspace();

  const decimals = workspace.displayPreferences.decimalPlaces;
  const { courseRows, sgpaResult, coursesWithDataCount } = activeSemesterSummary;

  const handleDownloadCsv = () => {
    const csv = exportSemesterSummaryToCsv(activeSemester.label, sgpaResult);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gradeorbit-${activeSemester.semesterId}-sgpa.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-sm)] sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-lg font-bold text-[var(--ink-primary)] sm:text-xl">
              Step 2 · Semester SGPA
            </h1>
            <p className="text-xs text-[var(--ink-secondary)]">
              Automatically pulls your saved subject marks from Step 1. PP non-credit courses are
              excluded.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="sgpa-semester" className="text-xs font-medium text-[var(--ink-secondary)]">
              Semester
            </label>
            <select
              id="sgpa-semester"
              value={activeSemester.semesterId}
              onChange={(e) => setSemesterId(e.target.value)}
              className="min-h-9 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1 text-sm"
            >
              {scheme.semesters.map((sem) => (
                <option key={sem.semesterId} value={sem.semesterId}>
                  {sem.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Smart Grade-Scale Bridge Banner */}
      {activeGradeProfile.mode === 'none' ? (
        <AlertBanner
          tone="info"
          title="No official SSAHE grade scale configured — choose how to convert marks"
          actions={
            <button
              type="button"
              onClick={() => setGradeProfileId(GRADE_PROFILE_PROVISIONAL_10PT_ID)}
              className="rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
            >
              Use Provisional 10-Pt Scale
            </button>
          }
        >
          {coursesWithDataCount > 0
            ? `You already have marks entered for ${coursesWithDataCount} subject(s). Click “Use Provisional 10-Pt Scale” to auto-convert them into estimated grade points, or type manual grade points below.`
            : 'Enter manual grade points (0–10) below, or enable the Provisional 10-Pt Reference Scale to auto-convert marks from Step 1.'}
        </AlertBanner>
      ) : (
        <AlertBanner tone="provisional" title="ESTIMATE — NOT AN OFFICIAL GRADE">
          Auto-converting saved Subject Marks using <strong>{activeGradeProfile.profileName}</strong>
          . You can override any subject’s grade point manually below.
        </AlertBanner>
      )}

      {/* SGPA Result Cards */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-sm)]">
          <p className="text-xs font-medium text-[var(--ink-secondary)]">Confirmed SGPA</p>
          <p className="mt-1 text-3xl font-extrabold tabular-nums text-[var(--status-confirmed-ink)]">
            {formatGpa(sgpaResult.confirmedSgpa, decimals)}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)] tabular-nums">
            {sgpaResult.confirmedCredits} confirmed credits ·{' '}
            {formatScore(sgpaResult.confirmedWeightedPoints, decimals)} weighted pts
          </p>
        </div>

        <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-sm)]">
          <p className="text-xs font-medium text-[var(--ink-secondary)]">Projected SGPA</p>
          <p className="mt-1 text-3xl font-extrabold tabular-nums text-[var(--accent-primary)]">
            {formatGpa(sgpaResult.projectedSgpa, decimals)}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)] tabular-nums">
            {sgpaResult.projectedCredits} of {sgpaResult.totalSchemeGradedCredits} graded credits ·{' '}
            {sgpaResult.incompleteCount} incomplete
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-sm)]">
          <div>
            <p className="text-xs font-medium text-[var(--ink-secondary)]">Credit-Weighted Formula</p>
            <p className="mt-1 font-mono text-xs text-[var(--ink-primary)]">
              {sgpaResult.formulaSummary}
            </p>
          </div>
          <div className="mt-3">
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </button>
          </div>
        </div>
      </section>

      {/* Linked Subject Marks -> Grade Points Table */}
      <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-sm)] sm:p-5">
        <h2 className="mb-3 text-base font-semibold text-[var(--ink-primary)]">
          Subjects Linked from Step 1 ({activeSemester.label})
        </h2>

        <div
          className="overflow-x-auto"
          tabIndex={0}
          role="region"
          aria-label="Semester course grade points"
        >
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-default)] text-xs text-[var(--ink-secondary)]">
                <th className="py-2 pr-3 font-semibold">Subject</th>
                <th className="py-2 pr-3 font-semibold text-right">Saved Marks</th>
                <th className="py-2 pr-3 font-semibold text-right">Credits</th>
                <th className="py-2 pr-3 font-semibold">Grade Point (0–10)</th>
                <th className="py-2 pr-3 font-semibold text-right">Weighted Pts</th>
                <th className="py-2 font-semibold text-right">Marks</th>
              </tr>
            </thead>
            <tbody>
              {courseRows.map((row, idx) => {
                const detail = sgpaResult.courseDetails[idx]!;
                const isPp = row.course.creditType === 'non_credit';
                const isManual =
                  row.manualOverride?.mode === 'manual_grade_point' &&
                  row.manualOverride.gradePoint !== null;

                return (
                  <tr
                    key={row.course.courseId}
                    className={`border-b border-[var(--border-default)] last:border-b-0 ${
                      isPp ? 'bg-[var(--bg-canvas)]/70' : ''
                    }`}
                  >
                    <td className="py-3 pr-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span translate="no" className="font-mono text-xs font-semibold text-[var(--ink-primary)]">
                          {row.course.courseCode}
                        </span>
                        <span className="font-medium text-[var(--ink-primary)]">
                          {row.course.title}
                        </span>
                      </div>
                      {isPp ? (
                        <div className="text-xs text-[var(--ink-muted)]">
                          {detail.exclusionReason}
                        </div>
                      ) : null}
                    </td>

                    <td className="py-3 pr-3 text-right tabular-nums">
                      {row.hasEnteredMarks ? (
                        <div>
                          <span className="font-semibold text-[var(--ink-primary)]">
                            {formatScore(row.effectiveScore, decimals)}
                          </span>
                          {!row.assessmentResult.isFullyConfirmed ? (
                            <div className="text-[11px] text-[var(--ink-muted)]">
                              pace ({formatScore(row.assessmentResult.confirmedScore, 1)}/
                              {formatScore(row.assessmentResult.confirmedWeightCompleted, 0)})
                            </div>
                          ) : null}
                        </div>
                      ) : (
                        <span className="text-xs text-[var(--ink-muted)]">—</span>
                      )}
                    </td>

                    <td className="py-3 pr-3 text-right tabular-nums">
                      {isPp ? <Badge tone="neutral">PP</Badge> : row.course.credits}
                    </td>

                    <td className="py-3 pr-3">
                      {isPp ? (
                        <span className="text-xs text-[var(--ink-muted)]">Excluded</span>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <label htmlFor={`gp-${row.course.courseId}`} className="sr-only">
                            Grade point for {row.course.title}
                          </label>
                          <input
                            id={`gp-${row.course.courseId}`}
                            name={`gp-${row.course.courseId}`}
                            type="number"
                            inputMode="decimal"
                            min={0}
                            max={10}
                            step="0.1"
                            placeholder="GP…"
                            value={row.gradeRecord.gradePoint ?? ''}
                            onChange={(e) => {
                              const raw = e.target.value;
                              const val =
                                raw === '' ? null : Math.min(10, Math.max(0, Number(raw)));
                              updateManualCourseGrade(row.course.courseId, {
                                courseId: row.course.courseId,
                                mode: val === null ? 'from_score' : 'manual_grade_point',
                                gradePoint: val,
                              });
                            }}
                            className="min-h-9 w-20 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 py-1 text-sm tabular-nums"
                          />
                          {row.gradeRecord.letterLabel ? (
                            <Badge tone="provisional">{row.gradeRecord.letterLabel}</Badge>
                          ) : isManual ? (
                            <Badge tone="info">Manual</Badge>
                          ) : null}
                          {isManual && row.hasEnteredMarks && activeGradeProfile.mode !== 'none' ? (
                            <button
                              type="button"
                              title="Reset to score from Marks Predictor"
                              aria-label={`Reset ${row.course.courseCode} to Marks Predictor score`}
                              onClick={() =>
                                updateManualCourseGrade(row.course.courseId, {
                                  courseId: row.course.courseId,
                                  mode: 'from_score',
                                  gradePoint: null,
                                })
                              }
                              className="rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                            >
                              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          ) : null}
                        </div>
                      )}
                    </td>

                    <td className="py-3 pr-3 text-right tabular-nums font-semibold">
                      {detail.weightedPoints !== null
                        ? formatScore(detail.weightedPoints, decimals)
                        : '—'}
                    </td>

                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onEditCourseMarks(row.course.courseId)}
                        className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-default)] px-2.5 py-1 text-xs font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
                      >
                        <Edit3 className="h-3 w-3" aria-hidden="true" />
                        Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <p className="mt-3 text-xs text-[var(--ink-secondary)]">
          Included graded credits: {sgpaResult.projectedCredits}. Excluded PP / non-credit courses:{' '}
          {sgpaResult.nonCreditCount}. Incomplete courses: {sgpaResult.incompleteCount}.
        </p>
      </section>

      {/* Branched Next-Step Footer */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--accent-primary)]/25 bg-[var(--accent-soft)]/50 p-4">
        <div className="text-xs sm:text-sm">
          <p className="font-semibold text-[var(--ink-primary)]">
            Synced automatically into CGPA
          </p>
          <p className="text-[var(--ink-secondary)]">
            Your semester SGPA feeds directly into your cumulative CGPA across semesters.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToCgpa}
          className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
        >
          Continue to CGPA
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </section>
    </div>
  );
}
