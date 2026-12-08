import type { AssessmentStatus } from '../domain/assessments/types';

export interface AttendanceBand {
  label: string;
  marks: number;
  minInclusive: number;
  maxExclusive: number | null;
}

export const ATTENDANCE_BANDS: AttendanceBand[] = [
  { label: 'Below 75%', marks: 0, minInclusive: 0, maxExclusive: 75 },
  { label: '75% – 79.99%', marks: 1, minInclusive: 75, maxExclusive: 80 },
  { label: '80% – 84.99%', marks: 2, minInclusive: 80, maxExclusive: 85 },
  { label: '85% – 89.99%', marks: 3, minInclusive: 85, maxExclusive: 90 },
  { label: '90% – 100%', marks: 5, minInclusive: 90, maxExclusive: null },
];

export interface AttendanceConversionResult {
  isValid: boolean;
  error: string | null;
  percentage: number | null;
  bandLabel: string | null;
  marksOutOfFive: number | null;
  confirmedContribution: number;
  projectedContribution: number;
  maxPossibleContribution: number;
  remainingWeight: number;
}

export function computeAveragedAttendancePercentage(
  lecturePct: number | null | undefined,
  labPct: number | null | undefined
): { percentage: number | null; error: string | null } {
  const hasLec = lecturePct !== null && lecturePct !== undefined && Number.isFinite(lecturePct);
  const hasLab = labPct !== null && labPct !== undefined && Number.isFinite(labPct);

  if (!hasLec && !hasLab) {
    return { percentage: null, error: null };
  }
  if (hasLec && (lecturePct! < 0 || lecturePct! > 100)) {
    return { percentage: null, error: 'Theory attendance must be between 0% and 100%.' };
  }
  if (hasLab && (labPct! < 0 || labPct! > 100)) {
    return { percentage: null, error: 'Lab attendance must be between 0% and 100%.' };
  }
  if (hasLec && hasLab) {
    return { percentage: (lecturePct! + labPct!) / 2, error: null };
  }
  return { percentage: hasLec ? lecturePct! : labPct!, error: null };
}

export function getDiscreteAttendanceMarks(percentage: number): {
  marks: number;
  bandLabel: string;
} {
  if (percentage >= 90) {
    return { marks: 5, bandLabel: '90% – 100%' };
  }
  if (percentage >= 85) {
    return { marks: 3, bandLabel: '85% – 89.99%' };
  }
  if (percentage >= 80) {
    return { marks: 2, bandLabel: '80% – 84.99%' };
  }
  if (percentage >= 75) {
    return { marks: 1, bandLabel: '75% – 79.99%' };
  }
  return { marks: 0, bandLabel: 'Below 75%' };
}

export function evaluateAttendanceComponent(
  percentage: number | null,
  status: AssessmentStatus,
  weight = 5
): AttendanceConversionResult {
  if (status === 'exempt' || status === 'not_applicable') {
    return {
      isValid: true,
      error: null,
      percentage: null,
      bandLabel: null,
      marksOutOfFive: null,
      confirmedContribution: 0,
      projectedContribution: 0,
      maxPossibleContribution: 0,
      remainingWeight: 0,
    };
  }

  if (status === 'absent') {
    return {
      isValid: true,
      error: null,
      percentage: 0,
      bandLabel: 'Below 75%',
      marksOutOfFive: 0,
      confirmedContribution: 0,
      projectedContribution: 0,
      maxPossibleContribution: 0,
      remainingWeight: 0,
    };
  }

  if (status === 'not_entered' || status === 'upcoming') {
    return {
      isValid: true,
      error: null,
      percentage: null,
      bandLabel: null,
      marksOutOfFive: null,
      confirmedContribution: 0,
      projectedContribution: 0,
      maxPossibleContribution: weight,
      remainingWeight: weight,
    };
  }

  if (percentage === null || !Number.isFinite(percentage)) {
    return {
      isValid: false,
      error: 'Enter an attendance percentage between 0% and 100%.',
      percentage: null,
      bandLabel: null,
      marksOutOfFive: null,
      confirmedContribution: 0,
      projectedContribution: 0,
      maxPossibleContribution: weight,
      remainingWeight: weight,
    };
  }

  if (percentage < 0 || percentage > 100) {
    return {
      isValid: false,
      error: 'Attendance percentage must be between 0% and 100%.',
      percentage,
      bandLabel: null,
      marksOutOfFive: null,
      confirmedContribution: 0,
      projectedContribution: 0,
      maxPossibleContribution: weight,
      remainingWeight: weight,
    };
  }

  const { marks, bandLabel } = getDiscreteAttendanceMarks(percentage);
  const scaledContribution = (marks / 5) * weight;

  if (status === 'completed') {
    return {
      isValid: true,
      error: null,
      percentage,
      bandLabel,
      marksOutOfFive: marks,
      confirmedContribution: scaledContribution,
      projectedContribution: scaledContribution,
      maxPossibleContribution: scaledContribution,
      remainingWeight: 0,
    };
  }

  // status === 'expected'
  return {
    isValid: true,
    error: null,
    percentage,
    bandLabel,
    marksOutOfFive: marks,
    confirmedContribution: 0,
    projectedContribution: scaledContribution,
    maxPossibleContribution: weight,
    remainingWeight: weight,
  };
}
