import { describe, expect, it } from 'vitest';
import {
  getGradeProfileById,
  GRADE_PROFILE_NONE_ID,
  GRADE_PROFILE_PROVISIONAL_10PT_ID,
} from '../../data/grade-profiles/profiles';
import type { GradeProfile } from '../../domain/grades/types';
import { convertScoreToGrade } from '../grade-conversion';

describe('grade conversion & safeguards', () => {
  it('never invents letter grades when no official scale is configured', () => {
    const noneProfile = getGradeProfileById(GRADE_PROFILE_NONE_ID);
    const res = convertScoreToGrade(92, noneProfile);
    expect(res.isAvailable).toBe(false);
    expect(res.matchedGrade).toBeNull();
    expect(res.isOfficial).toBe(false);
  });

  it('tests boundaries immediately below, on, and above thresholds without rounding first', () => {
    const prov = getGradeProfileById(GRADE_PROFILE_PROVISIONAL_10PT_ID);

    expect(convertScoreToGrade(89.99, prov).matchedGrade?.label).toBe('A+');
    expect(convertScoreToGrade(90.0, prov).matchedGrade?.label).toBe('O');
    expect(convertScoreToGrade(90.01, prov).matchedGrade?.label).toBe('O');

    expect(convertScoreToGrade(79.99, prov).matchedGrade?.label).toBe('A');
    expect(convertScoreToGrade(80.0, prov).matchedGrade?.label).toBe('A+');

    expect(convertScoreToGrade(39.99, prov).matchedGrade?.label).toBe('F');
    expect(convertScoreToGrade(40.0, prov).matchedGrade?.label).toBe('P');
    expect(convertScoreToGrade(100, prov).matchedGrade?.label).toBe('O');
    expect(convertScoreToGrade(0, prov).matchedGrade?.label).toBe('F');
    expect(convertScoreToGrade(85, prov).warningBadge).toBe('ESTIMATE — NOT AN OFFICIAL GRADE');
  });

  it('respects rounding policy when explicitly configured', () => {
    const prov = getGradeProfileById(GRADE_PROFILE_PROVISIONAL_10PT_ID);
    const ceilProfile: GradeProfile = { ...prov, roundingPolicy: 'ceil_integer' };
    expect(convertScoreToGrade(89.1, ceilProfile).matchedGrade?.label).toBe('O');
  });
});
