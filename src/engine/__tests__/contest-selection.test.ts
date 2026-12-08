import { describe, expect, it } from 'vitest';
import type { ContestEntry } from '../../domain/assessments/types';
import { evaluateContestsBestThree } from '../contest-selection';

function makeContest(
  idx: number,
  status: ContestEntry['status'],
  marksObtained: number | null,
  maximumMarks = 100
): ContestEntry {
  return {
    contestId: `contest-${idx}`,
    label: `Contest ${idx}`,
    status,
    marksObtained,
    maximumMarks,
  };
}

describe('contest best-3-of-4 selection', () => {
  it('selects best 3 of 4 completed contests with distinct marks', () => {
    const res = evaluateContestsBestThree([
      makeContest(1, 'completed', 80),
      makeContest(2, 'completed', 60),
      makeContest(3, 'completed', 90),
      makeContest(4, 'completed', 70),
    ]);
    // Best 3: 90, 80, 70 -> avg 80 -> 80% of 15 = 12.00
    expect(res.confirmedContribution).toBeCloseTo(12, 8);
    expect(res.projectedContribution).toBeCloseTo(12, 8);
    expect(res.items[1]!.role).toBe('dropped_confirmed');
    expect(res.items[0]!.role).toBe('included_confirmed');
    expect(res.items[2]!.role).toBe('included_confirmed');
    expect(res.items[3]!.role).toBe('included_confirmed');
  });

  it('handles 4 equal scores with neutral tie role', () => {
    const res = evaluateContestsBestThree([
      makeContest(1, 'completed', 80),
      makeContest(2, 'completed', 80),
      makeContest(3, 'completed', 80),
      makeContest(4, 'completed', 80),
    ]);
    expect(res.confirmedContribution).toBeCloseTo(12, 8);
    expect(res.hasTieAtCutoff).toBe(true);
    expect(res.items.every((i) => i.role === 'tied_neutral')).toBe(true);
  });

  it('handles tied lowest scores without singling out one as academically dropped', () => {
    const res = evaluateContestsBestThree([
      makeContest(1, 'completed', 90),
      makeContest(2, 'completed', 85),
      makeContest(3, 'completed', 60),
      makeContest(4, 'completed', 60),
    ]);
    // Best 3: 90, 85, 60 -> (0.9 + 0.85 + 0.6) * 5 = 11.75
    expect(res.confirmedContribution).toBeCloseTo(11.75, 8);
    expect(res.hasTieAtCutoff).toBe(true);
    expect(res.items[2]!.role).toBe('tied_neutral');
    expect(res.items[3]!.role).toBe('tied_neutral');
  });

  it('handles 1, 2, and 3 completed contests without treating upcoming contests as zero or dropped', () => {
    const one = evaluateContestsBestThree([
      makeContest(1, 'completed', 80),
      makeContest(2, 'upcoming', null),
      makeContest(3, 'upcoming', null),
      makeContest(4, 'not_entered', null),
    ]);
    expect(one.confirmedContribution).toBeCloseTo(4, 8); // 0.8 * 5
    expect(one.unknownCount).toBe(3);
    expect(one.maxPossibleContribution).toBeCloseTo(15, 8); // 3 open contests at 100% beat 80% -> 15
    expect(one.items.some((i) => i.role === 'dropped_confirmed')).toBe(false);

    const two = evaluateContestsBestThree([
      makeContest(1, 'completed', 80),
      makeContest(2, 'completed', 100),
      makeContest(3, 'upcoming', null),
      makeContest(4, 'upcoming', null),
    ]);
    expect(two.confirmedContribution).toBeCloseTo(9, 8); // 4 + 5
    expect(two.maxPossibleContribution).toBeCloseTo(15, 8); // 1.0 + 1.0 + 1.0 = 15

    const three = evaluateContestsBestThree([
      makeContest(1, 'completed', 80),
      makeContest(2, 'completed', 60),
      makeContest(3, 'completed', 100),
      makeContest(4, 'upcoming', null),
    ]);
    expect(three.confirmedContribution).toBeCloseTo(12, 8); // (0.8 + 0.6 + 1.0) * 5 = 12
    expect(three.maxPossibleContribution).toBeCloseTo(14, 8); // (1.0 + 1.0 + 0.8) * 5 = 14
    expect(three.items[3]!.role).toBe('pending');
  });

  it('handles expected future contest marks separately from confirmed marks', () => {
    const res = evaluateContestsBestThree([
      makeContest(1, 'completed', 80),
      makeContest(2, 'completed', 70),
      makeContest(3, 'completed', 90),
      makeContest(4, 'expected', 95),
    ]);
    expect(res.confirmedContribution).toBeCloseTo(12, 8); // 80+70+90 -> 12
    expect(res.projectedContribution).toBeCloseTo(13.25, 8); // 80+90+95 -> 265/300 * 15 = 13.25
    expect(res.items[1]!.role).toBe('dropped_projected');
  });

  it('handles absent according to policy and normalizes differing maximum marks', () => {
    const zeroPolicy = evaluateContestsBestThree(
      [
        makeContest(1, 'completed', 20, 25), // 80%
        makeContest(2, 'completed', 45, 50), // 90%
        makeContest(3, 'absent', null, 100), // 0%
        makeContest(4, 'completed', 70, 100), // 70%
      ],
      15,
      'zero'
    );
    // Normalized: 0.8, 0.9, 0.0, 0.7 -> best 3 = 0.9+0.8+0.7 = 2.4 * 5 = 12.0
    expect(zeroPolicy.confirmedContribution).toBeCloseTo(12, 8);

    const excludePolicy = evaluateContestsBestThree(
      [
        makeContest(1, 'completed', 20, 25),
        makeContest(2, 'completed', 45, 50),
        makeContest(3, 'absent', null, 100),
        makeContest(4, 'completed', 70, 100),
      ],
      15,
      'exclude_from_completed'
    );
    expect(excludePolicy.items[2]!.role).toBe('excluded');
    expect(excludePolicy.confirmedContribution).toBeCloseTo(12, 8);
  });
});
