import { describe, expect, it } from 'vitest';
import {
  getAssessmentProfileById,
  PROFILE_A_RELATIVE_SIX_ID,
  PROFILE_NO_CLASS_CIE_ONLY_ID,
  PROFILE_NO_CLASS_CIE_SEE_ID,
  PROFILE_TECH_COMM_ID,
} from '../../../data/assessment-profiles/profiles';
import { SSAHE_BE_2026_SCHEME } from '../../../data/schemes/ssahe-be-2026';
import { evaluateCourseAssessment } from '../../../engine/weighted-score';
import { createDefaultWorkspace } from '../../../services/persistence/storage';
import { applyParsedLmsRowsToWorkspace, parseLmsCsv } from '../csv-importer';

const SAMPLE_LMS_CSV = `Exam,Date,Duration,Score,Total,Integrity
"Python Contest 3 SSAHE",7 Dec,117:15,84,100,FLAGGED
"Web Dev · Contest 3 . SSAHE · Web Essentials",30 Nov,94:29,160,200,FLAGGED
"Mathematics Contest 3 SSAHE",23 Nov,69:17,72,100,FLAGGED
"Indian Knowledge System · Mid-Sem · SSAHE",17 Nov,16:50,60,100,FLAGGED
"Computer Fundamentals · Mid-Sem · SSAHE",16 Nov,11:53,85,100,FLAGGED
"Industrial Economics · Mid-Sem · SSAHE",16 Nov,18:44,55,100,FLAGGED
"Python Contest 2 SSAHE",16 Nov,86:39,64.4,100,FLAGGED
"Web Dev Contest 2 SSAHE Web Essentials",2 Nov,47:18,94,100,FLAGGED
"Technical Communication · Mid-Sem · SSAHE",31 Oct,41:01,97.5,100,FLAGGED
"Python · Mid-Sem · SSAHE · Python Programming Foundations",30 Oct,116:55,87.67,100,FLAGGED
"Web Dev · Mid-Sem . SSAHE · Web Essentials",28 Oct,103:58,92.31,100,FLAGGED
"Mathematics · Mid-Sem · SSAHE · Engineering Mathematics - 1",26 Oct,120:00,36,100,CLEAN
"Mathematics · Contest 2 · SSAHE · Engineering Mathematics - 1",19 Oct,54:58,48,100,FLAGGED
"Python · Contest 1 · SSAHE · Python Programming Foundations",12 Oct,88:47,80,100,FLAGGED
"Web Dev · Contest 1 . SSAHE · Web-Essentials-Basics",5 Oct,20:51,96,100,FLAGGED
"Mathematics Contest 1 SSAHE",28 Sept,47:59,72,100,FLAGGED`;

describe('Ugsot Exam App CSV importer', () => {
  it('matches all 16 real Ugsot CSV rows across 7 Semester 1 courses and preserves subject profiles', () => {
    const parsed = parseLmsCsv(SAMPLE_LMS_CSV, SSAHE_BE_2026_SCHEME.courses);
    expect(parsed.error).toBeNull();
    expect(parsed.rows).toHaveLength(16);
    expect(parsed.matchedCount).toBe(16);
    expect(parsed.unmatchedCount).toBe(0);
    expect(parsed.affectedCourseIds).toHaveLength(7);

    const base = createDefaultWorkspace();
    const updated = applyParsedLmsRowsToWorkspace(base, parsed.rows);
    const profileA = getAssessmentProfileById(PROFILE_A_RELATIVE_SIX_ID)!;

    // Web Dev: Contest 1 = 96/100, Contest 2 = 94/100, Contest 3 = 160/200 (80%), Mid-Sem = 92.31/100
    const webState = updated.courseAssessments['sem1-26sscs103']!;
    expect(webState.contests[2]!.marksObtained).toBe(160);
    expect(webState.contests[2]!.maximumMarks).toBe(200);
    const webEval = evaluateCourseAssessment(profileA, webState);
    expect(webEval.confirmedScore).toBeCloseTo(36.5775, 4);
    // Pace-based projection out of 40 completed weight = (36.5775 / 40) * 100 = 91.44375
    expect(webEval.normalizedProjectedScore).toBeCloseTo(91.44375, 4);

    // CF & IE keep No-Class CIE+SEE profile (no attendance/contests)
    const cfState = updated.courseAssessments['sem1-26sscs104']!;
    expect(cfState.assessmentProfileId).toBe(PROFILE_NO_CLASS_CIE_SEE_ID);
    expect(cfState.entries.mid_sem!.marksObtained).toBe(85);
    const cfEval = evaluateCourseAssessment(
      getAssessmentProfileById(PROFILE_NO_CLASS_CIE_SEE_ID)!,
      cfState
    );
    expect(cfEval.normalizedProjectedScore).toBeCloseTo(85, 4);

    // Tech Comm keeps Tech Comm profile (has attendance, no contests, no end-sem)
    const tcState = updated.courseAssessments['sem1-26hsck108']!;
    expect(tcState.assessmentProfileId).toBe(PROFILE_TECH_COMM_ID);
    expect(tcState.entries.mid_sem!.marksObtained).toBe(97.5);

    // IKS keeps No-Class CIE-Only profile
    const iksState = updated.courseAssessments['sem1-26hsik109']!;
    expect(iksState.assessmentProfileId).toBe(PROFILE_NO_CLASS_CIE_ONLY_ID);
    expect(iksState.entries.mid_sem!.marksObtained).toBe(60);
  });

  it('rejects empty or invalid CSV inputs cleanly', () => {
    expect(parseLmsCsv('', SSAHE_BE_2026_SCHEME.courses).error).toBeTruthy();
    const badNumbers = parseLmsCsv(
      'Exam,Date,Duration,Score,Total,Integrity\n"Python Contest 1 SSAHE",12 Oct,10:00,120,100,CLEAN',
      SSAHE_BE_2026_SCHEME.courses
    );
    expect(badNumbers.rows[0]!.status).toBe('invalid_numbers');
  });
});
