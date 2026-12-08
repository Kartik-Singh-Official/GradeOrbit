import type {
  FailedCoursePolicy,
  RepeatCoursePolicy,
  SemesterCourseGradeRecord,
  SemesterRecord,
} from '../domain/gpa/types';
import { calculateSgpa, type SgpaResult } from './sgpa';

export interface SemesterProgressionItem {
  semesterRecordId: string;
  semesterId: string;
  label: string;
  academicYear: string;
  status: SemesterRecord['status'];
  sgpaResult: SgpaResult;
  cumulativeProjectedCgpa: number | null;
}

export interface CgpaResult {
  confirmedCgpa: number | null;
  projectedCgpa: number | null;
  confirmedCredits: number;
  projectedCredits: number;
  confirmedWeightedPoints: number;
  projectedWeightedPoints: number;
  nonCreditCount: number;
  incompleteCount: number;
  replacedAttemptCount: number;
  semesterBreakdown: SemesterProgressionItem[];
  formulaSummary: string;
}

function resolveRepeatedCourses(
  allEntries: Array<{ semesterIndex: number; course: SemesterCourseGradeRecord }>,
  repeatPolicy: RepeatCoursePolicy
): {
  activeCourses: SemesterCourseGradeRecord[];
  replacedCount: number;
} {
  if (repeatPolicy === 'include_all_attempts') {
    return { activeCourses: allEntries.map((e) => e.course), replacedCount: 0 };
  }

  const grouped = new Map<string, Array<{ semesterIndex: number; course: SemesterCourseGradeRecord }>>();
  const ungrouped: SemesterCourseGradeRecord[] = [];

  for (const item of allEntries) {
    const key = item.course.attemptGroupId;
    if (!key) {
      ungrouped.push(item.course);
      continue;
    }
    const existing = grouped.get(key) ?? [];
    existing.push(item);
    grouped.set(key, existing);
  }

  let replacedCount = 0;
  const resolvedGroupCourses: SemesterCourseGradeRecord[] = [];

  for (const [, attempts] of grouped) {
    if (attempts.length === 1) {
      resolvedGroupCourses.push(attempts[0]!.course);
      continue;
    }

    const withGrades = attempts.filter(
      (a) => a.course.gradePoint !== null && a.course.status !== 'incomplete'
    );
    const pool = withGrades.length > 0 ? withGrades : attempts;

    let winner = pool[0]!;
    if (repeatPolicy === 'latest_attempt_replaces') {
      winner = pool.reduce((best, cur) => {
        const bestNum = best.course.attemptNumber ?? best.semesterIndex;
        const curNum = cur.course.attemptNumber ?? cur.semesterIndex;
        return curNum >= bestNum ? cur : best;
      });
    } else if (repeatPolicy === 'best_attempt_replaces') {
      winner = pool.reduce((best, cur) => {
        const bestGp = best.course.gradePoint ?? -1;
        const curGp = cur.course.gradePoint ?? -1;
        if (curGp > bestGp) return cur;
        if (curGp === bestGp) {
          const bestNum = best.course.attemptNumber ?? best.semesterIndex;
          const curNum = cur.course.attemptNumber ?? cur.semesterIndex;
          return curNum >= bestNum ? cur : best;
        }
        return best;
      });
    }

    replacedCount += attempts.length - 1;
    resolvedGroupCourses.push(winner.course);
  }

  return {
    activeCourses: [...ungrouped, ...resolvedGroupCourses],
    replacedCount,
  };
}

export function calculateCgpa(
  semesters: SemesterRecord[],
  policies: {
    failedCoursePolicy: FailedCoursePolicy;
    repeatCoursePolicy: RepeatCoursePolicy;
  } = {
    failedCoursePolicy: 'include_zero_in_gpa',
    repeatCoursePolicy: 'latest_attempt_replaces',
  }
): CgpaResult {
  const allEntries: Array<{ semesterIndex: number; course: SemesterCourseGradeRecord }> = [];
  semesters.forEach((sem, semesterIndex) => {
    sem.courses.forEach((course) => {
      allEntries.push({ semesterIndex, course });
    });
  });

  const { activeCourses, replacedCount } = resolveRepeatedCourses(
    allEntries,
    policies.repeatCoursePolicy
  );

  const cumulative = calculateSgpa(activeCourses, {
    failedCoursePolicy: policies.failedCoursePolicy,
  });

  // Compute semester-by-semester progression
  const semesterBreakdown: SemesterProgressionItem[] = semesters.map((sem, idx) => {
    const sgpaResult = calculateSgpa(sem.courses, {
      failedCoursePolicy: policies.failedCoursePolicy,
    });
    const upToIdxEntries = allEntries.filter((e) => e.semesterIndex <= idx);
    const resolvedUpTo = resolveRepeatedCourses(upToIdxEntries, policies.repeatCoursePolicy);
    const cumulativeUpTo = calculateSgpa(resolvedUpTo.activeCourses, {
      failedCoursePolicy: policies.failedCoursePolicy,
    });

    return {
      semesterRecordId: sem.semesterRecordId,
      semesterId: sem.semesterId,
      label: sem.label,
      academicYear: sem.academicYear,
      status: sem.status,
      sgpaResult,
      cumulativeProjectedCgpa: cumulativeUpTo.projectedSgpa,
    };
  });

  const formulaSummary =
    cumulative.projectedCredits > 0
      ? `CGPA = Σ(gradedCredits × gradePoint) / Σ(gradedCredits) = ${cumulative.projectedWeightedPoints.toFixed(2)} / ${cumulative.projectedCredits}`
      : 'Add at least one graded semester course with a grade point to calculate CGPA.';

  return {
    confirmedCgpa: cumulative.confirmedSgpa,
    projectedCgpa: cumulative.projectedSgpa,
    confirmedCredits: cumulative.confirmedCredits,
    projectedCredits: cumulative.projectedCredits,
    confirmedWeightedPoints: cumulative.confirmedWeightedPoints,
    projectedWeightedPoints: cumulative.projectedWeightedPoints,
    nonCreditCount: cumulative.nonCreditCount,
    incompleteCount: cumulative.incompleteCount,
    replacedAttemptCount: replacedCount,
    semesterBreakdown,
    formulaSummary,
  };
}
