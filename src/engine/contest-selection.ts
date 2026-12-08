import type { AbsentPolicy, ContestEntry } from '../domain/assessments/types';
import {
  getEffectiveRawMarks,
  isConfirmedStatus,
  isExcludedStatus,
  isPendingOrUnknownStatus,
  validateComponentMarks,
} from './assessment-status';
import { nearlyEqual } from './formatting';

export type ContestSelectionRole =
  | 'included_confirmed'
  | 'included_projected'
  | 'included_tentative'
  | 'dropped_confirmed'
  | 'dropped_projected'
  | 'tied_neutral'
  | 'pending'
  | 'excluded';

export interface ContestItemResult {
  contestId: string;
  label: string;
  status: ContestEntry['status'];
  marksObtained: number | null;
  maximumMarks: number;
  normalizedScore: number | null;
  weightedContribution: number;
  role: ContestSelectionRole;
  validationError: string | null;
}

export interface ContestEvaluationResult {
  items: ContestItemResult[];
  confirmedContribution: number;
  projectedContribution: number;
  maxPossibleContribution: number;
  applicableMaxWeight: number;
  remainingWeight: number;
  confirmedCount: number;
  projectedCount: number;
  unknownCount: number;
  hasTieAtCutoff: boolean;
  hasValidationErrors: boolean;
  explanation: string;
}

interface NormalizedCandidate {
  index: number;
  contestId: string;
  normalized: number;
  isConfirmed: boolean;
}

export function evaluateContestsBestThree(
  contests: ContestEntry[],
  componentWeight = 15,
  absentPolicy: AbsentPolicy = 'zero'
): ContestEvaluationResult {
  const perContestWeight = componentWeight / 3;
  const validationResults = contests.map((c) =>
    validateComponentMarks(c.marksObtained, c.maximumMarks, c.status)
  );
  const hasValidationErrors = validationResults.some((v) => !v.isValid);

  const confirmedCandidates: NormalizedCandidate[] = [];
  const projectedCandidates: NormalizedCandidate[] = [];
  let unknownCount = 0;
  let excludedCount = 0;

  contests.forEach((contest, index) => {
    const validation = validationResults[index]!;
    if (isExcludedStatus(contest.status, absentPolicy)) {
      excludedCount += 1;
      return;
    }
    if (isPendingOrUnknownStatus(contest.status)) {
      unknownCount += 1;
      return;
    }

    const raw = getEffectiveRawMarks(contest.marksObtained, contest.status, absentPolicy);
    if (!validation.isValid || raw === null) {
      unknownCount += 1;
      return;
    }

    const normalized = raw / contest.maximumMarks;
    if (isConfirmedStatus(contest.status, absentPolicy)) {
      confirmedCandidates.push({
        index,
        contestId: contest.contestId,
        normalized,
        isConfirmed: true,
      });
      projectedCandidates.push({
        index,
        contestId: contest.contestId,
        normalized,
        isConfirmed: true,
      });
    } else if (contest.status === 'expected') {
      projectedCandidates.push({
        index,
        contestId: contest.contestId,
        normalized,
        isConfirmed: false,
      });
    }
  });

  // Sort descending deterministically (higher normalized first, then earlier index)
  const sortDesc = (a: NormalizedCandidate, b: NormalizedCandidate) => {
    if (!nearlyEqual(a.normalized, b.normalized)) {
      return b.normalized - a.normalized;
    }
    return a.index - b.index;
  };

  const sortedConfirmed = [...confirmedCandidates].sort(sortDesc);
  const sortedProjected = [...projectedCandidates].sort(sortDesc);

  const selectedConfirmed = sortedConfirmed.slice(0, 3);
  const selectedProjected = sortedProjected.slice(0, 3);

  const confirmedContribution = selectedConfirmed.reduce(
    (sum, item) => sum + item.normalized * perContestWeight,
    0
  );
  const projectedContribution = selectedProjected.reduce(
    (sum, item) => sum + item.normalized * perContestWeight,
    0
  );

  // Max possible final contribution: confirmed stay locked, non-excluded non-confirmed can score up to 1.0
  const maxCandidates: number[] = [];
  contests.forEach((contest, index) => {
    if (isExcludedStatus(contest.status, absentPolicy)) return;
    const raw = getEffectiveRawMarks(contest.marksObtained, contest.status, absentPolicy);
    if (validationResults[index]!.isValid && isConfirmedStatus(contest.status, absentPolicy) && raw !== null) {
      maxCandidates.push(raw / contest.maximumMarks);
    } else {
      maxCandidates.push(1);
    }
  });
  maxCandidates.sort((a, b) => b - a);
  const applicableMaxSlots = Math.min(3, maxCandidates.length);
  const applicableMaxWeight = applicableMaxSlots * perContestWeight;
  const maxPossibleContribution = maxCandidates
    .slice(0, applicableMaxSlots)
    .reduce((sum, norm) => sum + norm * perContestWeight, 0);

  const remainingWeight = Math.max(0, maxPossibleContribution - confirmedContribution);

  // Determine roles and tie states without claiming a definitive drop while future contests exist
  const selectedProjectedIds = new Set(selectedProjected.map((c) => c.contestId));
  const allFourEligible = projectedCandidates.length === 4 && unknownCount === 0 && excludedCount === 0;
  const allFourConfirmed = confirmedCandidates.length === 4 && unknownCount === 0 && excludedCount === 0;

  let hasTieAtCutoff = false;
  const tiedAtCutoffIds = new Set<string>();
  if (allFourEligible && sortedProjected.length === 4) {
    const thirdScore = sortedProjected[2]!.normalized;
    const fourthScore = sortedProjected[3]!.normalized;
    if (nearlyEqual(thirdScore, fourthScore)) {
      hasTieAtCutoff = true;
      sortedProjected.forEach((c) => {
        if (nearlyEqual(c.normalized, thirdScore)) {
          tiedAtCutoffIds.add(c.contestId);
        }
      });
    }
  }

  const items: ContestItemResult[] = contests.map((contest, index) => {
    const validation = validationResults[index]!;
    if (isExcludedStatus(contest.status, absentPolicy)) {
      return {
        contestId: contest.contestId,
        label: contest.label,
        status: contest.status,
        marksObtained: contest.marksObtained,
        maximumMarks: contest.maximumMarks,
        normalizedScore: null,
        weightedContribution: 0,
        role: 'excluded',
        validationError: validation.error,
      };
    }

    const raw = getEffectiveRawMarks(contest.marksObtained, contest.status, absentPolicy);
    if (!validation.isValid || isPendingOrUnknownStatus(contest.status) || raw === null) {
      return {
        contestId: contest.contestId,
        label: contest.label,
        status: contest.status,
        marksObtained: contest.marksObtained,
        maximumMarks: contest.maximumMarks,
        normalizedScore: null,
        weightedContribution: 0,
        role: 'pending',
        validationError: validation.error,
      };
    }

    const normalized = raw / contest.maximumMarks;
    const isSelected = selectedProjectedIds.has(contest.contestId);
    let role: ContestSelectionRole;

    if (hasTieAtCutoff && tiedAtCutoffIds.has(contest.contestId)) {
      role = 'tied_neutral';
    } else if (!allFourEligible) {
      role = isSelected
        ? isConfirmedStatus(contest.status, absentPolicy)
          ? 'included_tentative'
          : 'included_projected'
        : 'dropped_projected';
    } else if (allFourConfirmed) {
      role = isSelected ? 'included_confirmed' : 'dropped_confirmed';
    } else {
      role = isSelected
        ? isConfirmedStatus(contest.status, absentPolicy)
          ? 'included_confirmed'
          : 'included_projected'
        : 'dropped_projected';
    }

    return {
      contestId: contest.contestId,
      label: contest.label,
      status: contest.status,
      marksObtained: raw,
      maximumMarks: contest.maximumMarks,
      normalizedScore: normalized,
      weightedContribution: isSelected ? normalized * perContestWeight : 0,
      role,
      validationError: validation.error,
    };
  });

  let explanation: string;
  if (projectedCandidates.length === 0) {
    explanation = `No contest scores entered yet (${unknownCount} pending). Pending contests are not treated as zero.`;
  } else if (!allFourEligible) {
    explanation = `Using ${projectedCandidates.length} available contest${projectedCandidates.length === 1 ? '' : 's'} (${confirmedCandidates.length} confirmed, ${unknownCount} pending). No contest is marked definitively dropped while future entries remain.`;
  } else if (hasTieAtCutoff) {
    explanation =
      'Multiple contests tie at the lowest score, so the tie does not affect the best-3 total. No single contest is singled out as academically dropped.';
  } else if (allFourConfirmed) {
    const dropped = items.find((i) => i.role === 'dropped_confirmed');
    explanation = `Best 3 of 4 confirmed contests counted (${dropped?.label ?? 'lowest'} excluded from total).`;
  } else {
    const dropped = items.find((i) => i.role === 'dropped_projected');
    explanation = `Projected best 3 of 4 (${dropped?.label ?? 'lowest'} currently lowest; subject to change once expected scores are confirmed).`;
  }

  return {
    items,
    confirmedContribution,
    projectedContribution,
    maxPossibleContribution,
    applicableMaxWeight,
    remainingWeight,
    confirmedCount: confirmedCandidates.length,
    projectedCount: projectedCandidates.length,
    unknownCount,
    hasTieAtCutoff,
    hasValidationErrors,
    explanation,
  };
}
