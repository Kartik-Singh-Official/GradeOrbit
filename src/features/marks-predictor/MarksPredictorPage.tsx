import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  HelpCircle,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useWorkspace } from '../../app/WorkspaceContext';
import { AlertBanner } from '../../components/ui/AlertBanner';
import { Badge, type BadgeTone } from '../../components/ui/Badge';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { ASSESSMENT_PROFILES } from '../../data/assessment-profiles/profiles';
import type { AssessmentStatus } from '../../domain/assessments/types';
import {
  computeAveragedAttendancePercentage,
  ATTENDANCE_BANDS,
} from '../../engine/attendance';
import type { ContestSelectionRole } from '../../engine/contest-selection';
import { formatScore } from '../../engine/formatting';
import { convertScoreToGrade } from '../../engine/grade-conversion';
import { evaluateCourseAssessment } from '../../engine/weighted-score';
import { LmsImportModal } from '../lms-import/LmsImportModal';

const STATUS_LABELS: Record<AssessmentStatus, string> = {
  not_entered: 'Not entered',
  upcoming: 'Upcoming',
  expected: 'Expected (estimate)',
  completed: 'Completed (confirmed)',
  absent: 'Absent',
  exempt: 'Exempt',
  not_applicable: 'Not applicable',
};

const CONTEST_ROLE_META: Record<ContestSelectionRole, { label: string; tone: BadgeTone }> = {
  included_confirmed: { label: 'Included (Best 3)', tone: 'confirmed' },
  included_projected: { label: 'Included (Projected)', tone: 'provisional' },
  included_tentative: { label: 'Counted so far', tone: 'info' },
  dropped_confirmed: { label: 'Excluded (Lowest of 4)', tone: 'neutral' },
  dropped_projected: { label: 'Lowest so far (May change)', tone: 'provisional' },
  tied_neutral: { label: 'Tied at cutoff (Neutral)', tone: 'info' },
  pending: { label: 'Pending / Not zero', tone: 'neutral' },
  excluded: { label: 'Excluded', tone: 'neutral' },
};

interface MarksPredictorPageProps {
  initialCourseId?: string;
  onGoToSgpa: () => void;
}

export function MarksPredictorPage({ initialCourseId, onGoToSgpa }: MarksPredictorPageProps) {
  const {
    workspace,
    scheme,
    activeSemester,
    semesterCourses,
    activeGradeProfile,
    activeSemesterSummary,
    getCourseProfile,
    getCourseAssessmentState,
    setSemesterId,
    setCourseProfileOverride,
    updateCourseAssessment,
    clearCourseAssessment,
    enableDemoMode,
  } = useWorkspace();

  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    initialCourseId ?? semesterCourses[0]?.courseId ?? ''
  );
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [lmsOpen, setLmsOpen] = useState(false);

  useEffect(() => {
    if (initialCourseId && semesterCourses.some((c) => c.courseId === initialCourseId)) {
      setSelectedCourseId(initialCourseId);
    } else if (!semesterCourses.some((c) => c.courseId === selectedCourseId)) {
      setSelectedCourseId(semesterCourses[0]?.courseId ?? '');
    }
  }, [initialCourseId, semesterCourses, selectedCourseId]);

  const selectedCourse = useMemo(
    () =>
      semesterCourses.find((c) => c.courseId === selectedCourseId) ?? semesterCourses[0],
    [semesterCourses, selectedCourseId]
  );

  if (!selectedCourse) {
    return (
      <AlertBanner tone="danger" title="No courses available">
        No courses match the selected programme and semester.
      </AlertBanner>
    );
  }

  const profile = getCourseProfile(selectedCourse);
  const assessmentState = getCourseAssessmentState(selectedCourse);
  const evaluation = evaluateCourseAssessment(profile, assessmentState, {
    seeEligibilityEnabled: workspace.policies.seeEligibilityEnabled,
  });

  const displayScore = evaluation.isFullyConfirmed
    ? evaluation.confirmedScore
    : (evaluation.normalizedProjectedScore ?? evaluation.projectedScore);
  const gradeConversion = convertScoreToGrade(
    evaluation.confirmedCount > 0 || evaluation.expectedCount > 0 ? displayScore : null,
    activeGradeProfile
  );
  const decimals = workspace.displayPreferences.decimalPlaces;
  const hasAnyData = evaluation.confirmedCount > 0 || evaluation.expectedCount > 0;
  const isWorkspaceClean =
    Object.keys(workspace.courseAssessments).length === 0 &&
    Object.keys(workspace.manualCourseGrades).length === 0;

  const updateScalarEntry = (
    componentId: string,
    patch: Partial<typeof assessmentState.entries[string]>
  ) => {
    const existing = assessmentState.entries[componentId] ?? {
      componentId,
      status: 'not_entered' as AssessmentStatus,
      marksObtained: null,
      maximumMarks: 100,
    };
    const nextEntry = { ...existing, ...patch };
    if (
      patch.marksObtained !== undefined &&
      patch.marksObtained !== null &&
      (existing.status === 'not_entered' || existing.status === 'upcoming') &&
      patch.status === undefined
    ) {
      nextEntry.status = 'completed';
    }
    updateCourseAssessment(selectedCourse.courseId, {
      ...assessmentState,
      entries: {
        ...assessmentState.entries,
        [componentId]: nextEntry,
      },
    });
  };

  const updateContestEntry = (
    contestId: string,
    patch: Partial<typeof assessmentState.contests[number]>
  ) => {
    const nextContests = assessmentState.contests.map((c) => {
      if (c.contestId !== contestId) return c;
      const updated = { ...c, ...patch };
      if (
        patch.marksObtained !== undefined &&
        patch.marksObtained !== null &&
        (c.status === 'not_entered' || c.status === 'upcoming') &&
        patch.status === undefined
      ) {
        updated.status = 'completed';
      }
      return updated;
    });
    updateCourseAssessment(selectedCourse.courseId, {
      ...assessmentState,
      contests: nextContests,
    });
  };

  return (
    <div className="space-y-5">
      {/* Header + Quick LMS Import & Semester Switcher */}
      <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-sm)] sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-lg font-bold text-[var(--ink-primary)] sm:text-xl">
              Step 1 · Marks per Subject
            </h1>
            <p className="text-xs text-[var(--ink-secondary)]">
              Enter marks or import your LMS CSV. Every saved subject flows straight into SGPA and
              CGPA.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="mp-semester" className="sr-only">
              Semester
            </label>
            <select
              id="mp-semester"
              value={activeSemester.semesterId}
              onChange={(e) => setSemesterId(e.target.value)}
              className="min-h-9 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium"
            >
              {scheme.semesters.map((s) => (
                <option key={s.semesterId} value={s.semesterId}>
                  {s.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setLmsOpen(true)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
              Import LMS CSV
            </button>

            {isWorkspaceClean ? (
              <button
                type="button"
                onClick={enableDemoMode}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-sm)] border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Load Sample Demo
              </button>
            ) : null}
          </div>
        </div>

        {/* Fast Subject Pill Switcher */}
        <div className="mt-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <label htmlFor="mp-subject" className="text-xs font-semibold text-[var(--ink-secondary)]">
              Choose Subject ({semesterCourses.length})
            </label>
            <span className="text-xs text-[var(--ink-muted)]">
              {activeSemesterSummary.coursesWithDataCount} of {semesterCourses.length} started
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick subject switcher">
            {activeSemesterSummary.courseRows.map((row) => {
              const isSelected = row.course.courseId === selectedCourse.courseId;
              return (
                <button
                  key={row.course.courseId}
                  type="button"
                  onClick={() => setSelectedCourseId(row.course.courseId)}
                  className={`inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border px-2.5 py-1.5 text-xs transition-colors ${
                    isSelected
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] font-semibold text-[var(--accent-ink)]'
                      : 'border-[var(--border-default)] bg-[var(--bg-canvas)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <span translate="no" className="font-mono text-[11px]">
                    {row.course.courseCode}
                  </span>
                  <span className="hidden sm:inline truncate max-w-36">{row.course.title}</span>
                  {row.hasEnteredMarks ? (
                    <span className="rounded bg-white/90 px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-[var(--status-confirmed-ink)]">
                      {row.effectiveScore.toFixed(1)}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Accessible <select> mirror for keyboard/screen-reader & compact control */}
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <select
              id="mp-subject"
              aria-label="Subject"
              value={selectedCourse.courseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="min-h-10 w-full min-w-0 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm"
            >
              {semesterCourses.map((c) => (
                <option key={c.courseId} value={c.courseId}>
                  {c.courseCode} — {c.title} ({c.creditType === 'non_credit' ? 'PP' : `${c.credits} cr`})
                </option>
              ))}
            </select>

            <div className="flex min-w-0 items-center gap-2">
              <label htmlFor="mp-profile" className="sr-only">
                Assessment Profile
              </label>
              <select
                id="mp-profile"
                value={profile.profileId}
                onChange={(e) => setCourseProfileOverride(selectedCourse.courseId, e.target.value)}
                className="min-h-10 w-full min-w-0 flex-1 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
              >
                {ASSESSMENT_PROFILES.map((ap) => (
                  <option key={ap.profileId} value={ap.profileId}>
                    {ap.profileName}
                  </option>
                ))}
              </select>
              {hasAnyData ? (
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(true)}
                  aria-label={`Clear marks for ${selectedCourse.courseCode}`}
                  className="inline-flex min-h-10 items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-default)] px-2.5 py-1.5 text-xs font-medium text-[var(--status-danger-ink)] hover:bg-[var(--status-danger-bg)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* Clean Empty Hint when fresh */}
      {isWorkspaceClean ? (
        <AlertBanner tone="info" title="Clean workspace — ready for your marks">
          Start typing marks below or click <strong>Import LMS CSV</strong> to populate subjects from
          your college LMS export. Blank and upcoming items are never treated as zero.
        </AlertBanner>
      ) : null}

      {/* Score Summary Strip */}
      <section
        aria-label="Subject score summary"
        className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-sm)] sm:p-5"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-center">
          <div>
            <p className="text-xs font-medium text-[var(--ink-secondary)]">
              {evaluation.isFullyConfirmed ? 'Confirmed Final Score' : 'Earned So Far'}
            </p>
            <p className="mt-0.5 text-3xl font-extrabold tabular-nums text-[var(--ink-primary)]">
              {formatScore(evaluation.confirmedScore, decimals)}
              <span className="ml-1 text-base font-medium text-[var(--ink-muted)]">
                / {evaluation.applicableMaxWeight}
              </span>
            </p>
            <p className="text-xs tabular-nums text-[var(--ink-muted)]">
              Out of {formatScore(evaluation.confirmedWeightCompleted, decimals)} completed weight
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-[var(--ink-secondary)]">
              {evaluation.isFullyConfirmed ? 'Final Score' : 'Projected Pace (Out of 100)'}
            </p>
            <p className="mt-0.5 text-2xl font-bold tabular-nums text-[var(--accent-primary)]">
              {evaluation.normalizedProjectedScore !== null
                ? formatScore(evaluation.normalizedProjectedScore, decimals)
                : '—'}
              <span className="ml-1 text-sm font-medium text-[var(--ink-muted)]">
                / {evaluation.applicableMaxWeight}
              </span>
            </p>
            <p className="text-xs tabular-nums text-[var(--ink-muted)]">
              Max achievable: {formatScore(evaluation.maxAchievableScore, decimals)} ·{' '}
              {evaluation.unknownCount} pending
            </p>
          </div>

          <div className="flex flex-col items-start gap-1 sm:items-end">
            {activeGradeProfile.mode === 'none' ? (
              <Badge tone="neutral">No Official Grade Scale Configured</Badge>
            ) : gradeConversion.matchedGrade ? (
              <>
                <div className="text-lg font-bold text-[var(--ink-primary)]">
                  Estimated: {gradeConversion.matchedGrade.label} (
                  {gradeConversion.matchedGrade.gradePoint} GP)
                </div>
                {gradeConversion.warningBadge ? (
                  <Badge tone="provisional">{gradeConversion.warningBadge}</Badge>
                ) : null}
              </>
            ) : (
              <Badge tone="provisional">Enter marks to estimate grade</Badge>
            )}
          </div>
        </div>
      </section>

      {/* Component Input Cards */}
      <section aria-label="Assessment components" className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {profile.components.map((comp) => {
          if (comp.inputType === 'contest_best_three') {
            const contestEval = evaluation.contestDetail;
            return (
              <div
                key={comp.componentId}
                className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-sm)] md:col-span-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-default)] pb-3">
                  <div>
                    <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                      {comp.name}
                    </h2>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      {contestEval?.explanation}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone="info">Weight: {comp.weight}%</Badge>
                    <span className="text-sm font-bold tabular-nums text-[var(--ink-primary)]">
                      {formatScore(contestEval?.projectedContribution ?? 0, decimals)} /{' '}
                      {comp.weight}
                    </span>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {assessmentState.contests.map((contest, idx) => {
                    const itemResult = contestEval?.items[idx];
                    const roleMeta = itemResult
                      ? CONTEST_ROLE_META[itemResult.role]
                      : CONTEST_ROLE_META.pending;
                    const marksDisabled =
                      contest.status === 'absent' ||
                      contest.status === 'exempt' ||
                      contest.status === 'not_applicable';

                    return (
                      <div
                        key={contest.contestId}
                        className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-canvas)] p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[var(--ink-primary)]">
                            {contest.label}
                          </span>
                          <Badge tone={roleMeta.tone}>{roleMeta.label}</Badge>
                        </div>

                        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                          <div className="flex flex-col gap-1 sm:col-span-3">
                            <label
                              htmlFor={`${contest.contestId}-status`}
                              className="text-xs font-medium text-[var(--ink-secondary)]"
                            >
                              Status
                            </label>
                            <select
                              id={`${contest.contestId}-status`}
                              value={contest.status}
                              onChange={(e) => {
                                const nextStatus = e.target.value as AssessmentStatus;
                                updateContestEntry(contest.contestId, {
                                  status: nextStatus,
                                  marksObtained:
                                    nextStatus === 'upcoming' ||
                                    nextStatus === 'not_entered' ||
                                    nextStatus === 'absent' ||
                                    nextStatus === 'exempt' ||
                                    nextStatus === 'not_applicable'
                                      ? null
                                      : contest.marksObtained,
                                });
                              }}
                              className="min-h-9 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 py-1 text-xs"
                            >
                              {comp.statusOptions.map((st) => (
                                <option key={st} value={st}>
                                  {STATUS_LABELS[st]}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex flex-col gap-1 sm:col-span-2">
                            <label
                              htmlFor={`${contest.contestId}-marks`}
                              className="text-xs font-medium text-[var(--ink-secondary)]"
                            >
                              Marks Obtained
                            </label>
                            <input
                              id={`${contest.contestId}-marks`}
                              name={`${contest.contestId}-marks`}
                              type="number"
                              inputMode="decimal"
                              step="0.01"
                              min={0}
                              max={contest.maximumMarks}
                              disabled={marksDisabled}
                              placeholder={marksDisabled ? 'Disabled' : 'e.g., 84…'}
                              value={contest.marksObtained ?? ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateContestEntry(contest.contestId, {
                                  marksObtained: val === '' ? null : Number(val),
                                });
                              }}
                              className="min-h-9 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1 text-sm tabular-nums disabled:bg-[var(--bg-subtle)]"
                            />
                          </div>

                          <div className="flex flex-col gap-1">
                            <label
                              htmlFor={`${contest.contestId}-max`}
                              className="text-xs font-medium text-[var(--ink-secondary)]"
                            >
                              Max Marks
                            </label>
                            <input
                              id={`${contest.contestId}-max`}
                              name={`${contest.contestId}-max`}
                              type="number"
                              inputMode="decimal"
                              step="1"
                              min={1}
                              value={contest.maximumMarks}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                updateContestEntry(contest.contestId, {
                                  maximumMarks: Number.isFinite(val) && val > 0 ? val : 100,
                                });
                              }}
                              className="min-h-9 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1 text-sm tabular-nums"
                            />
                          </div>
                        </div>

                        {itemResult?.validationError ? (
                          <p role="alert" className="mt-1.5 text-xs font-medium text-[var(--status-danger-ink)]">
                            {itemResult.validationError}
                          </p>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          }

          if (comp.inputType === 'percentage_band') {
            const entry = assessmentState.entries[comp.componentId] ?? {
              componentId: comp.componentId,
              status: 'not_entered' as AssessmentStatus,
              marksObtained: null,
              maximumMarks: 100,
            };
            const attEval = evaluation.attendanceDetail;
            const disabled = entry.status === 'exempt' || entry.status === 'not_applicable';

            return (
              <div
                key={comp.componentId}
                className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-sm)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                    {comp.name}
                  </h2>
                  <Badge tone="info">Weight: {comp.weight}%</Badge>
                </div>

                <div className="mt-3 space-y-3">
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor={`status-${comp.componentId}`}
                      className="text-xs font-medium text-[var(--ink-secondary)]"
                    >
                      Status
                    </label>
                    <select
                      id={`status-${comp.componentId}`}
                      value={entry.status}
                      onChange={(e) => {
                        const nextStatus = e.target.value as AssessmentStatus;
                        updateScalarEntry(comp.componentId, {
                          status: nextStatus,
                          marksObtained:
                            nextStatus === 'upcoming' ||
                            nextStatus === 'not_entered' ||
                            nextStatus === 'exempt' ||
                            nextStatus === 'not_applicable'
                              ? null
                              : entry.marksObtained,
                        });
                      }}
                      className="min-h-9 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1 text-sm"
                    >
                      {comp.statusOptions.map((st) => (
                        <option key={st} value={st}>
                          {STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedCourse.hasLabAttendanceMerge ? (
                    <div className="space-y-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-canvas)] p-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="text-xs font-medium text-[var(--ink-secondary)]">
                          Merged Theory + Lab Attendance (Averaged)
                        </span>
                        <span className="text-xs font-semibold tabular-nums text-[var(--accent-primary)]">
                          {attEval?.marksOutOfFive !== null && attEval?.marksOutOfFive !== undefined
                            ? `Avg ${attEval.percentage?.toFixed(1)}% → ${attEval.marksOutOfFive} / 5 marks`
                            : 'Pending'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor="input-attendance-theory"
                            className="text-[11px] font-medium text-[var(--ink-secondary)]"
                          >
                            Theory Attendance (%)
                          </label>
                          <input
                            id="input-attendance-theory"
                            type="number"
                            inputMode="decimal"
                            min={0}
                            max={100}
                            step="0.1"
                            disabled={disabled}
                            placeholder="e.g., 89…"
                            value={entry.lectureAttendancePct ?? ''}
                            onChange={(e) => {
                              const v = e.target.value;
                              const lec = v === '' ? null : Number(v);
                              const avg = computeAveragedAttendancePercentage(
                                lec,
                                entry.labAttendancePct
                              );
                              updateScalarEntry(comp.componentId, {
                                lectureAttendancePct: lec,
                                marksObtained: avg.percentage,
                                maximumMarks: 100,
                              });
                            }}
                            className="min-h-9 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1 text-sm tabular-nums disabled:bg-[var(--bg-subtle)]"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor="input-attendance-lab"
                            className="text-[11px] font-medium text-[var(--ink-secondary)]"
                          >
                            Lab Attendance (%)
                          </label>
                          <input
                            id="input-attendance-lab"
                            type="number"
                            inputMode="decimal"
                            min={0}
                            max={100}
                            step="0.1"
                            disabled={disabled}
                            placeholder="e.g., 93…"
                            value={entry.labAttendancePct ?? ''}
                            onChange={(e) => {
                              const v = e.target.value;
                              const lab = v === '' ? null : Number(v);
                              const avg = computeAveragedAttendancePercentage(
                                entry.lectureAttendancePct,
                                lab
                              );
                              updateScalarEntry(comp.componentId, {
                                labAttendancePct: lab,
                                marksObtained: avg.percentage,
                                maximumMarks: 100,
                              });
                            }}
                            className="min-h-9 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1 text-sm tabular-nums disabled:bg-[var(--bg-subtle)]"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor={`input-${comp.componentId}`}
                          className="text-xs font-medium text-[var(--ink-secondary)]"
                        >
                          Attendance Percentage (%)
                        </label>
                        <span className="text-xs font-semibold tabular-nums text-[var(--accent-primary)]">
                          {attEval?.marksOutOfFive !== null && attEval?.marksOutOfFive !== undefined
                            ? `${attEval.marksOutOfFive} / 5 marks (${attEval.bandLabel})`
                            : 'Pending'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <input
                          id={`input-${comp.componentId}`}
                          name={comp.componentId}
                          type="number"
                          inputMode="decimal"
                          min={0}
                          max={100}
                          step="0.1"
                          disabled={disabled}
                          placeholder="e.g., 88…"
                          value={entry.marksObtained ?? ''}
                          onChange={(e) => {
                            const v = e.target.value;
                            updateScalarEntry(comp.componentId, {
                              marksObtained: v === '' ? null : Number(v),
                              maximumMarks: 100,
                            });
                          }}
                          className="min-h-9 w-28 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1 text-sm tabular-nums disabled:bg-[var(--bg-subtle)]"
                        />
                        <input
                          aria-label="Attendance percentage slider"
                          type="range"
                          min={0}
                          max={100}
                          step={1}
                          disabled={disabled}
                          value={entry.marksObtained ?? 0}
                          onChange={(e) =>
                            updateScalarEntry(comp.componentId, {
                              marksObtained: Number(e.target.value),
                              maximumMarks: 100,
                            })
                          }
                          className="w-full accent-[var(--accent-primary)]"
                        />
                      </div>
                    </div>
                  )}

                  {attEval?.error ? (
                    <p role="alert" className="text-xs font-medium text-[var(--status-danger-ink)]">
                      {attEval.error}
                    </p>
                  ) : null}

                  <div className="grid grid-cols-5 gap-1 text-center text-xs">
                    {ATTENDANCE_BANDS.map((band) => {
                      const isActive = attEval?.bandLabel === band.label;
                      return (
                        <div
                          key={band.label}
                          className={`min-w-0 rounded border px-1 py-1 ${
                            isActive
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] font-semibold text-[var(--accent-ink)]'
                              : 'border-[var(--border-default)] bg-[var(--bg-canvas)] text-[var(--ink-muted)]'
                          }`}
                        >
                          <div className="truncate text-[10px]">{band.label}</div>
                          <div className="tabular-nums">{band.marks} mk</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          }

          // Standard raw marks component
          const entry = assessmentState.entries[comp.componentId] ?? {
            componentId: comp.componentId,
            status: 'not_entered' as AssessmentStatus,
            marksObtained: null,
            maximumMarks: comp.defaultMaxMarks,
          };
          const compEval = evaluation.componentBreakdowns.find(
            (b) => b.componentId === comp.componentId
          );
          const marksDisabled =
            entry.status === 'absent' ||
            entry.status === 'exempt' ||
            entry.status === 'not_applicable';

          return (
            <div
              key={comp.componentId}
              className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-sm)]"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-[var(--ink-primary)]">{comp.name}</h2>
                <Badge tone="info">Weight: {comp.weight}%</Badge>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="flex flex-col gap-1 sm:col-span-3">
                  <label
                    htmlFor={`status-${comp.componentId}`}
                    className="text-xs font-medium text-[var(--ink-secondary)]"
                  >
                    Status
                  </label>
                  <select
                    id={`status-${comp.componentId}`}
                    value={entry.status}
                    onChange={(e) => {
                      const nextStatus = e.target.value as AssessmentStatus;
                      updateScalarEntry(comp.componentId, {
                        status: nextStatus,
                        marksObtained:
                          nextStatus === 'upcoming' ||
                          nextStatus === 'not_entered' ||
                          nextStatus === 'absent' ||
                          nextStatus === 'exempt' ||
                          nextStatus === 'not_applicable'
                            ? null
                            : entry.marksObtained,
                      });
                    }}
                    className="min-h-9 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1 text-sm"
                  >
                    {comp.statusOptions.map((st) => (
                      <option key={st} value={st}>
                        {STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1 sm:col-span-2">
                  <label
                    htmlFor={`input-${comp.componentId}`}
                    className="text-xs font-medium text-[var(--ink-secondary)]"
                  >
                    Marks Obtained
                  </label>
                  <input
                    id={`input-${comp.componentId}`}
                    name={comp.componentId}
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min={0}
                    max={entry.maximumMarks}
                    disabled={marksDisabled}
                    placeholder={marksDisabled ? 'Disabled' : `0 – ${entry.maximumMarks}…`}
                    value={entry.marksObtained ?? ''}
                    onChange={(e) => {
                      const v = e.target.value;
                      updateScalarEntry(comp.componentId, {
                        marksObtained: v === '' ? null : Number(v),
                      });
                    }}
                    className="min-h-9 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1 text-sm tabular-nums disabled:bg-[var(--bg-subtle)]"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor={`max-${comp.componentId}`}
                    className="text-xs font-medium text-[var(--ink-secondary)]"
                  >
                    Max Marks
                  </label>
                  <input
                    id={`max-${comp.componentId}`}
                    name={`${comp.componentId}-max`}
                    type="number"
                    inputMode="decimal"
                    step="1"
                    min={1}
                    value={entry.maximumMarks}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      updateScalarEntry(comp.componentId, {
                        maximumMarks: Number.isFinite(val) && val > 0 ? val : comp.defaultMaxMarks,
                      });
                    }}
                    className="min-h-9 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1 text-sm tabular-nums"
                  />
                </div>
              </div>

              {compEval?.validationError ? (
                <p role="alert" className="mt-2 text-xs font-medium text-[var(--status-danger-ink)]">
                  {compEval.validationError}
                </p>
              ) : (
                <p className="mt-2 text-xs text-[var(--ink-muted)] tabular-nums">
                  Weighted:{' '}
                  <strong className="text-[var(--ink-primary)]">
                    {formatScore(compEval?.projectedContribution ?? 0, decimals)} /{' '}
                    {compEval?.applicableMaxWeight ?? comp.weight}
                  </strong>
                </p>
              )}
            </div>
          );
        })}
      </section>

      {/* Collapsible Breakdown Table */}
      <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-sm)]">
        <button
          type="button"
          onClick={() => setShowBreakdown((p) => !p)}
          aria-expanded={showBreakdown}
          className="flex w-full items-center justify-between text-left text-sm font-semibold text-[var(--ink-primary)]"
        >
          <span className="inline-flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
            Weighted Score Breakdown & Calculation Details
          </span>
          {showBreakdown ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        {showBreakdown ? (
          <div
            className="mt-3 overflow-x-auto"
            tabIndex={0}
            role="region"
            aria-label="Weighted score breakdown table"
          >
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[var(--border-default)] text-xs text-[var(--ink-secondary)]">
                  <th className="py-2 pr-3 font-semibold">Component</th>
                  <th className="py-2 pr-3 font-semibold text-right">Confirmed</th>
                  <th className="py-2 pr-3 font-semibold text-right">Projected</th>
                  <th className="py-2 font-semibold text-right">Max</th>
                </tr>
              </thead>
              <tbody>
                {evaluation.componentBreakdowns.map((item) => (
                  <tr
                    key={item.componentId}
                    className="border-b border-[var(--border-default)] last:border-b-0"
                  >
                    <td className="py-2 pr-3">
                      <div className="font-medium text-[var(--ink-primary)]">{item.name}</div>
                      <div className="text-xs text-[var(--ink-muted)]">{item.explanation}</div>
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">
                      {formatScore(item.confirmedContribution, decimals)}
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums font-medium">
                      {formatScore(item.projectedContribution, decimals)}
                    </td>
                    <td className="py-2 text-right tabular-nums text-[var(--ink-secondary)]">
                      {formatScore(item.applicableMaxWeight, decimals)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      {/* Branched Next-Step Footer */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--accent-primary)]/25 bg-[var(--accent-soft)]/50 p-4">
        <div className="text-xs sm:text-sm">
          <p className="font-semibold text-[var(--ink-primary)]">
            Saved automatically to {activeSemester.label}
          </p>
          <p className="text-[var(--ink-secondary)]">
            {activeSemesterSummary.coursesWithDataCount} of {semesterCourses.length} subjects have
            marks ready for SGPA.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToSgpa}
          className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
        >
          Continue to SGPA
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </section>

      <LmsImportModal open={lmsOpen} onClose={() => setLmsOpen(false)} />

      <ConfirmDialog
        open={showClearConfirm}
        title={`Clear marks for ${selectedCourse.courseCode}?`}
        description="This removes all entered marks and contest scores for this subject."
        confirmLabel="Clear Subject Marks"
        destructive
        onCancel={() => setShowClearConfirm(false)}
        onConfirm={() => {
          clearCourseAssessment(selectedCourse);
          setShowClearConfirm(false);
        }}
      />
    </div>
  );
}
