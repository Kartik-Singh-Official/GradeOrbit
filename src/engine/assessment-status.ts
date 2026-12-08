import type { AbsentPolicy, AssessmentStatus } from '../domain/assessments/types';

export function isExcludedStatus(status: AssessmentStatus, absentPolicy: AbsentPolicy): boolean {
  if (status === 'exempt' || status === 'not_applicable') return true;
  if (status === 'absent' && absentPolicy === 'exclude_from_completed') return true;
  return false;
}

export function isConfirmedStatus(status: AssessmentStatus, absentPolicy: AbsentPolicy): boolean {
  if (status === 'completed') return true;
  if (status === 'absent' && absentPolicy === 'zero') return true;
  return false;
}

export function isProjectedStatus(status: AssessmentStatus, absentPolicy: AbsentPolicy): boolean {
  return isConfirmedStatus(status, absentPolicy) || status === 'expected';
}

export function isPendingOrUnknownStatus(status: AssessmentStatus): boolean {
  return status === 'not_entered' || status === 'upcoming';
}

export interface MarksValidationResult {
  isValid: boolean;
  error: string | null;
}

export function validateComponentMarks(
  marksObtained: number | null,
  maximumMarks: number,
  status: AssessmentStatus
): MarksValidationResult {
  if (!Number.isFinite(maximumMarks) || maximumMarks <= 0) {
    return { isValid: false, error: 'Maximum marks must be greater than 0.' };
  }

  if (
    status === 'not_entered' ||
    status === 'upcoming' ||
    status === 'absent' ||
    status === 'exempt' ||
    status === 'not_applicable'
  ) {
    return { isValid: true, error: null };
  }

  if (marksObtained === null || !Number.isFinite(marksObtained)) {
    return { isValid: false, error: 'Enter marks or switch status to Upcoming / Not entered.' };
  }

  if (marksObtained < 0) {
    return { isValid: false, error: 'Marks cannot be negative.' };
  }

  if (marksObtained > maximumMarks) {
    return {
      isValid: false,
      error: `Marks (${marksObtained}) cannot exceed maximum marks (${maximumMarks}).`,
    };
  }

  return { isValid: true, error: null };
}

export function getEffectiveRawMarks(
  marksObtained: number | null,
  status: AssessmentStatus,
  absentPolicy: AbsentPolicy
): number | null {
  if (status === 'absent') {
    return absentPolicy === 'zero' ? 0 : null;
  }
  if (status === 'completed' || status === 'expected') {
    return marksObtained;
  }
  return null;
}
