import { describe, expect, it } from 'vitest';
import {
  computeAveragedAttendancePercentage,
  evaluateAttendanceComponent,
  getDiscreteAttendanceMarks,
} from '../attendance';

describe('attendance conversion (Profile A)', () => {
  it.each([
    [0, 0, 'Below 75%'],
    [74.99, 0, 'Below 75%'],
    [75, 1, '75% – 79.99%'],
    [79.99, 1, '75% – 79.99%'],
    [80, 2, '80% – 84.99%'],
    [84.99, 2, '80% – 84.99%'],
    [85, 3, '85% – 89.99%'],
    [89.99, 3, '85% – 89.99%'],
    [90, 5, '90% – 100%'],
    [100, 5, '90% – 100%'],
  ])('maps %s%% to %s marks (%s) without a 4-mark band', (pct, expectedMarks, expectedBand) => {
    const result = getDiscreteAttendanceMarks(pct);
    expect(result.marks).toBe(expectedMarks);
    expect(result.bandLabel).toBe(expectedBand);
  });

  it('rejects negative and >100 attendance percentages', () => {
    const negative = evaluateAttendanceComponent(-0.1, 'completed');
    expect(negative.isValid).toBe(false);
    expect(negative.error).toMatch(/between 0% and 100%/i);

    const over = evaluateAttendanceComponent(100.01, 'completed');
    expect(over.isValid).toBe(false);
    expect(over.error).toMatch(/between 0% and 100%/i);
  });

  it('keeps upcoming/not_entered attendance out of confirmed score without treating as 0', () => {
    const upcoming = evaluateAttendanceComponent(null, 'upcoming');
    expect(upcoming.isValid).toBe(true);
    expect(upcoming.confirmedContribution).toBe(0);
    expect(upcoming.projectedContribution).toBe(0);
    expect(upcoming.maxPossibleContribution).toBe(5);
    expect(upcoming.remainingWeight).toBe(5);
  });

  it('keeps expected attendance separate from confirmed attendance', () => {
    const expected = evaluateAttendanceComponent(86, 'expected');
    expect(expected.isValid).toBe(true);
    expect(expected.marksOutOfFive).toBe(3);
    expect(expected.confirmedContribution).toBe(0);
    expect(expected.projectedContribution).toBe(3);
    expect(expected.remainingWeight).toBe(5);
  });

  it('averages lecture and lab attendance accurately for merged lab courses', () => {
    const avg = computeAveragedAttendancePercentage(86, 90);
    expect(avg.error).toBeNull();
    expect(avg.percentage).toBeCloseTo(88, 6);
    expect(getDiscreteAttendanceMarks(avg.percentage!).marks).toBe(3);

    const high = computeAveragedAttendancePercentage(89, 93);
    expect(high.percentage).toBeCloseTo(91, 6);
    expect(getDiscreteAttendanceMarks(high.percentage!).marks).toBe(5);

    expect(computeAveragedAttendancePercentage(-5, 90).error).toBeTruthy();
    expect(computeAveragedAttendancePercentage(80, 105).error).toBeTruthy();
  });
});
