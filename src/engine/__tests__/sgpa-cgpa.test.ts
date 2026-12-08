import { describe, expect, it } from 'vitest';
import type { SemesterCourseGradeRecord, SemesterRecord } from '../../domain/gpa/types';
import { calculateCgpa } from '../cgpa';
import { calculateSgpa } from '../sgpa';

function graded(
  id: string,
  credits: number,
  gradePoint: number | null,
  status: SemesterCourseGradeRecord['status'] = 'completed',
  extra?: Partial<SemesterCourseGradeRecord>
): SemesterCourseGradeRecord {
  return {
    recordId: id,
    courseCode: id.toUpperCase(),
    title: `Course ${id}`,
    credits,
    creditType: 'graded',
    status,
    gradePoint,
    source: 'manual',
    ...extra,
  };
}

function ppCourse(id: string): SemesterCourseGradeRecord {
  return {
    recordId: id,
    courseCode: id.toUpperCase(),
    title: `Non-Credit ${id}`,
    credits: null,
    creditType: 'non_credit',
    status: 'completed',
    gradePoint: 10, // even if someone passed a number, PP must be ignored
    source: 'manual',
  };
}

describe('SGPA and CGPA engine & mathematical invariants', () => {
  it('computes credit-weighted SGPA accurately and separates confirmed vs projected', () => {
    const courses = [
      graded('c1', 4, 9, 'completed'),
      graded('c2', 3, 8, 'completed'),
      graded('c3', 1, 10, 'projected'),
      graded('c4', 2, null, 'incomplete'),
    ];
    const res = calculateSgpa(courses);
    // Confirmed: (4*9 + 3*8) / (4+3) = 60 / 7
    expect(res.confirmedSgpa).toBeCloseTo(60 / 7, 8);
    expect(res.confirmedCredits).toBe(7);
    // Projected: (60 + 1*10) / 8 = 70 / 8 = 8.75
    expect(res.projectedSgpa).toBeCloseTo(8.75, 8);
    expect(res.projectedCredits).toBe(8);
    expect(res.totalSchemeGradedCredits).toBe(10);
    expect(res.incompleteCount).toBe(1);
  });

  it('prevents division by zero on empty or all-incomplete sets', () => {
    expect(calculateSgpa([]).confirmedSgpa).toBeNull();
    expect(calculateSgpa([graded('c1', 4, null, 'incomplete')]).projectedSgpa).toBeNull();
  });

  it('Invariant: adding a PP non-credit course does not alter SGPA or CGPA', () => {
    const base = [graded('a', 4, 9), graded('b', 3, 7)];
    const withPp = [...base, ppCourse('pp1')];
    expect(calculateSgpa(withPp).confirmedSgpa).toBeCloseTo(calculateSgpa(base).confirmedSgpa!, 10);

    const semBase: SemesterRecord[] = [
      { semesterRecordId: 's1', semesterId: 'sem-1', label: 'Sem 1', academicYear: '2026-27', schemeVersion: '2026.1.0', status: 'completed', courses: base },
    ];
    const semWithPp: SemesterRecord[] = [
      { ...semBase[0]!, courses: withPp },
    ];
    expect(calculateCgpa(semWithPp).confirmedCgpa).toBeCloseTo(calculateCgpa(semBase).confirmedCgpa!, 10);
  });

  it('Invariant: adding a course with GP equal to current GPA preserves GPA', () => {
    const base = [graded('a', 4, 8), graded('b', 2, 8)]; // GPA = 8.0
    const added = [...base, graded('c', 3, 8)];
    expect(calculateSgpa(added).confirmedSgpa).toBeCloseTo(8.0, 10);
  });

  it('Invariant: higher grade point in positive-credit course never lowers GPA; reordering preserves GPA', () => {
    const base = [graded('a', 4, 8), graded('b', 3, 7)];
    const baseSgpa = calculateSgpa(base).confirmedSgpa!;
    const improved = [graded('a', 4, 8), graded('b', 3, 9)];
    expect(calculateSgpa(improved).confirmedSgpa!).toBeGreaterThanOrEqual(baseSgpa);

    const reordered = [graded('b', 3, 7), graded('a', 4, 8)];
    expect(calculateSgpa(reordered).confirmedSgpa).toBeCloseTo(baseSgpa, 10);
  });

  it('computes course-level CGPA across unequal semester credits and respects repeat policies', () => {
    const sem1: SemesterRecord = {
      semesterRecordId: 's1',
      semesterId: 'sem-1',
      label: 'Sem 1',
      academicYear: '2026-27',
      schemeVersion: '2026.1.0',
      status: 'completed',
      courses: [
        graded('math1', 4, 0, 'completed', { isPassing: false, attemptGroupId: 'grp-math', attemptNumber: 1 }),
        graded('cs1', 16, 9, 'completed'),
      ],
    };
    const sem2: SemesterRecord = {
      semesterRecordId: 's2',
      semesterId: 'sem-2',
      label: 'Sem 2',
      academicYear: '2026-27',
      schemeVersion: '2026.1.0',
      status: 'completed',
      courses: [
        graded('math1-repeat', 4, 8, 'completed', { isPassing: true, attemptGroupId: 'grp-math', attemptNumber: 2 }),
        graded('cs2', 6, 10, 'completed'),
      ],
    };

    const latestReplaces = calculateCgpa([sem1, sem2], {
      failedCoursePolicy: 'include_zero_in_gpa',
      repeatCoursePolicy: 'latest_attempt_replaces',
    });
    // Credits: 16 (9) + 4 (8) + 6 (10) = 26 credits; points = 144 + 32 + 60 = 236
    expect(latestReplaces.confirmedCredits).toBe(26);
    expect(latestReplaces.confirmedCgpa).toBeCloseTo(236 / 26, 8);
    expect(latestReplaces.replacedAttemptCount).toBe(1);

    const includeAll = calculateCgpa([sem1, sem2], {
      failedCoursePolicy: 'include_zero_in_gpa',
      repeatCoursePolicy: 'include_all_attempts',
    });
    expect(includeAll.confirmedCredits).toBe(30);
    expect(includeAll.confirmedCgpa).toBeCloseTo(236 / 30, 8);
  });
});
