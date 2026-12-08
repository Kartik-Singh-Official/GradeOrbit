import { Edit3, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useWorkspace } from '../../app/WorkspaceContext';
import { Badge } from '../../components/ui/Badge';
import type { GradeRecordStatus, SemesterCourseGradeRecord, SemesterRecord } from '../../domain/gpa/types';
import { formatGpa, formatScore } from '../../engine/formatting';

interface CgpaCalculatorPageProps {
  onOpenSemesterSgpa: (semesterId: string) => void;
}

export function CgpaCalculatorPage({ onOpenSemesterSgpa }: CgpaCalculatorPageProps) {
  const {
    workspace,
    scheme,
    liveSchemeSemesters,
    combinedCgpaResult,
    upsertCustomSemesterRecord,
    deleteCustomSemesterRecord,
  } = useWorkspace();

  const [newSemLabel, setNewSemLabel] = useState('');
  const [newSemYear, setNewSemYear] = useState('2027-28');
  const decimals = workspace.displayPreferences.decimalPlaces;

  const liveSemIds = new Set(scheme.semesters.map((s) => s.semesterId));
  const customSemesters = Object.values(workspace.semesterRecords).filter(
    (r) => !liveSemIds.has(r.semesterId)
  );

  const handleAddCustomSemester = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newSemLabel.trim() || `Semester ${liveSchemeSemesters.length + customSemesters.length + 1}`;
    const id = `custom-sem-${Date.now()}`;
    upsertCustomSemesterRecord({
      semesterRecordId: id,
      semesterId: id,
      label,
      academicYear: newSemYear.trim() || '2027-28',
      schemeVersion: scheme.version,
      status: 'completed',
      courses: [
        {
          recordId: `c-${Date.now()}`,
          courseCode: 'COURSE1',
          title: 'Course 1',
          credits: 4,
          creditType: 'graded',
          status: 'completed',
          gradePoint: null,
          source: 'manual',
        },
      ],
    });
    setNewSemLabel('');
  };

  const updateCourseInCustomSem = (
    sem: SemesterRecord,
    recordId: string,
    patch: Partial<SemesterCourseGradeRecord>
  ) => {
    const nextCourses = sem.courses.map((c) =>
      c.recordId === recordId ? { ...c, ...patch } : c
    );
    const hasIncomplete = nextCourses.some(
      (c) => c.creditType === 'graded' && (c.status === 'incomplete' || c.gradePoint === null)
    );
    const hasProjected = nextCourses.some((c) => c.status === 'projected');
    const nextStatus: GradeRecordStatus = hasIncomplete
      ? 'incomplete'
      : hasProjected
        ? 'projected'
        : 'completed';
    upsertCustomSemesterRecord({ ...sem, status: nextStatus, courses: nextCourses });
  };

  const addCourseToCustomSem = (sem: SemesterRecord) => {
    const idx = sem.courses.length + 1;
    upsertCustomSemesterRecord({
      ...sem,
      courses: [
        ...sem.courses,
        {
          recordId: `c-${Date.now()}-${idx}`,
          courseCode: `SUB${idx}`,
          title: `Subject ${idx}`,
          credits: 3,
          creditType: 'graded',
          status: 'completed',
          gradePoint: null,
          source: 'manual',
        },
      ],
    });
  };

  const removeCourseFromCustomSem = (sem: SemesterRecord, recordId: string) => {
    upsertCustomSemesterRecord({
      ...sem,
      courses: sem.courses.filter((c) => c.recordId !== recordId),
    });
  };

  return (
    <div className="space-y-5">
      <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-sm)] sm:p-5">
        <h1 className="text-lg font-bold text-[var(--ink-primary)] sm:text-xl">
          Step 3 · Cumulative CGPA
        </h1>
        <p className="text-xs text-[var(--ink-secondary)]">
          Automatically combines your live Semesters 1 & 2 from Marks/SGPA plus any additional
          semesters below.
        </p>
      </section>

      {/* Cumulative CGPA Summary */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-sm)]">
          <p className="text-xs font-medium text-[var(--ink-secondary)]">Confirmed CGPA</p>
          <p className="mt-1 text-3xl font-extrabold tabular-nums text-[var(--status-confirmed-ink)]">
            {formatGpa(combinedCgpaResult.confirmedCgpa, decimals)}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)] tabular-nums">
            {combinedCgpaResult.confirmedCredits} confirmed credits ·{' '}
            {formatScore(combinedCgpaResult.confirmedWeightedPoints, decimals)} pts
          </p>
        </div>

        <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-sm)]">
          <p className="text-xs font-medium text-[var(--ink-secondary)]">Projected CGPA</p>
          <p className="mt-1 text-3xl font-extrabold tabular-nums text-[var(--accent-primary)]">
            {formatGpa(combinedCgpaResult.projectedCgpa, decimals)}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)] tabular-nums">
            {combinedCgpaResult.projectedCredits} cumulative graded credits
          </p>
        </div>

        <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-sm)]">
          <p className="text-xs font-medium text-[var(--ink-secondary)]">Formula</p>
          <p className="mt-1 font-mono text-xs text-[var(--ink-primary)]">
            {combinedCgpaResult.formulaSummary}
          </p>
        </div>
      </section>

      {/* Live Scheme Semesters (Automatically Linked from Marks & SGPA) */}
      <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-sm)] sm:p-5">
        <h2 className="mb-3 text-base font-semibold text-[var(--ink-primary)]">
          Live Semesters (Auto-Synced from Marks & SGPA)
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {liveSchemeSemesters.map((semSummary) => (
            <div
              key={semSummary.semester.semesterId}
              className="flex flex-col justify-between rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-canvas)] p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                    {semSummary.semester.label}
                  </h3>
                  <Badge
                    tone={
                      semSummary.sgpaResult.projectedCredits > 0 ? 'info' : 'neutral'
                    }
                  >
                    {semSummary.sgpaResult.projectedCredits} /{' '}
                    {semSummary.semester.expectedGradedCredits} cr
                  </Badge>
                </div>
                <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--ink-primary)]">
                  {formatGpa(semSummary.sgpaResult.projectedSgpa, decimals)}
                  <span className="ml-1.5 text-xs font-normal text-[var(--ink-secondary)]">
                    SGPA
                  </span>
                </p>
              </div>

              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => onOpenSemesterSgpa(semSummary.semester.semesterId)}
                  className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit Semester SGPA
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Add Extra / Future Semesters */}
      <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-sm)] sm:p-5">
        <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
          Add Additional Semester (3rd–8th Sem or Prior Credits)
        </h2>
        <form onSubmit={handleAddCustomSemester} className="mt-3 flex flex-wrap items-end gap-2.5">
          <div className="flex flex-1 min-w-44 flex-col gap-1">
            <label htmlFor="cgpa-new-sem" className="text-xs font-medium text-[var(--ink-secondary)]">
              Semester Name
            </label>
            <input
              id="cgpa-new-sem"
              type="text"
              placeholder="e.g., 3rd Semester…"
              value={newSemLabel}
              onChange={(e) => setNewSemLabel(e.target.value)}
              className="min-h-9 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm"
            />
          </div>
          <div className="flex w-32 flex-col gap-1">
            <label htmlFor="cgpa-new-year" className="text-xs font-medium text-[var(--ink-secondary)]">
              Academic Year
            </label>
            <input
              id="cgpa-new-year"
              type="text"
              placeholder="2027-28…"
              value={newSemYear}
              onChange={(e) => setNewSemYear(e.target.value)}
              className="min-h-9 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm"
            />
          </div>
          <button
            type="submit"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Semester
          </button>
        </form>
      </section>

      {customSemesters.map((sem) => (
        <section
          key={sem.semesterRecordId}
          className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-sm)] sm:p-5"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-[var(--ink-primary)]">{sem.label}</h3>
              <Badge tone="neutral">{sem.academicYear}</Badge>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => addCourseToCustomSem(sem)}
                className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-default)] px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Course
              </button>
              <button
                type="button"
                aria-label={`Remove ${sem.label}`}
                onClick={() => deleteCustomSemesterRecord(sem.semesterRecordId)}
                className="rounded-[var(--radius-sm)] p-1.5 text-[var(--ink-muted)] hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger-ink)]"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            className="overflow-x-auto"
            tabIndex={0}
            role="region"
            aria-label={`${sem.label} courses`}
          >
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[var(--border-default)] text-xs text-[var(--ink-secondary)]">
                  <th className="py-2 pr-2 font-semibold">Code</th>
                  <th className="py-2 pr-2 font-semibold">Title</th>
                  <th className="py-2 pr-2 font-semibold">Type</th>
                  <th className="py-2 pr-2 font-semibold">Credits</th>
                  <th className="py-2 pr-2 font-semibold">GP (0–10)</th>
                  <th className="py-2 font-semibold text-right">Remove</th>
                </tr>
              </thead>
              <tbody>
                {sem.courses.map((course) => (
                  <tr
                    key={course.recordId}
                    className="border-b border-[var(--border-default)] last:border-b-0"
                  >
                    <td className="py-2 pr-2">
                      <input
                        aria-label={`Course code for ${course.title}`}
                        type="text"
                        value={course.courseCode}
                        onChange={(e) =>
                          updateCourseInCustomSem(sem, course.recordId, {
                            courseCode: e.target.value,
                          })
                        }
                        className="w-24 rounded border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-xs"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <input
                        aria-label={`Course title for ${course.courseCode}`}
                        type="text"
                        value={course.title}
                        onChange={(e) =>
                          updateCourseInCustomSem(sem, course.recordId, {
                            title: e.target.value,
                          })
                        }
                        className="min-w-36 w-full rounded border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 py-1 text-xs"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <select
                        aria-label={`Credit type for ${course.courseCode}`}
                        value={course.creditType}
                        onChange={(e) => {
                          const ct = e.target.value as 'graded' | 'non_credit';
                          updateCourseInCustomSem(sem, course.recordId, {
                            creditType: ct,
                            credits: ct === 'non_credit' ? null : (course.credits ?? 3),
                          });
                        }}
                        className="rounded border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 py-1 text-xs"
                      >
                        <option value="graded">Graded</option>
                        <option value="non_credit">PP</option>
                      </select>
                    </td>
                    <td className="py-2 pr-2">
                      <input
                        aria-label={`Credits for ${course.courseCode}`}
                        type="number"
                        min={0}
                        max={20}
                        step="1"
                        disabled={course.creditType === 'non_credit'}
                        value={course.creditType === 'non_credit' ? '' : (course.credits ?? 0)}
                        placeholder="PP"
                        onChange={(e) =>
                          updateCourseInCustomSem(sem, course.recordId, {
                            credits: Math.max(0, Number(e.target.value)),
                          })
                        }
                        className="w-16 rounded border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 py-1 text-xs tabular-nums disabled:bg-[var(--bg-subtle)]"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <input
                        aria-label={`Grade point for ${course.courseCode}`}
                        type="number"
                        min={0}
                        max={10}
                        step="0.1"
                        disabled={course.creditType === 'non_credit'}
                        value={course.gradePoint ?? ''}
                        placeholder="—"
                        onChange={(e) => {
                          const raw = e.target.value;
                          updateCourseInCustomSem(sem, course.recordId, {
                            gradePoint:
                              raw === '' ? null : Math.min(10, Math.max(0, Number(raw))),
                            status: raw === '' ? 'incomplete' : 'completed',
                          });
                        }}
                        className="w-16 rounded border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 py-1 text-xs tabular-nums disabled:bg-[var(--bg-subtle)]"
                      />
                    </td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        aria-label={`Remove ${course.courseCode}`}
                        onClick={() => removeCourseFromCustomSem(sem, course.recordId)}
                        className="rounded p-1 text-[var(--ink-muted)] hover:text-[var(--status-danger-ink)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
