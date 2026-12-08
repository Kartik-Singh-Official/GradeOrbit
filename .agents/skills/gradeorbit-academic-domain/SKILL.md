---
name: gradeorbit-academic-domain
description: Domain rules and evidence guardrails for GradeOrbit's academic scheme, assessment profiles, attendance conversion, contest selection, PP credits, and provisional grade scales. Read before modifying src/domain/, src/data/, or src/engine/.
---

# GradeOrbit Academic Domain Rules

Before editing academic data or calculation code, read:
- `docs/academic-evidence-register.md`
- `docs/academic-rules.md`
- `docs/academic-questions.md`

## Non-Negotiable Invariants

1. **No fabricated official rules:** Never label a provisional or assumed grade scale as official SSAHE policy. Provisional outputs must carry an explicit estimate warning (`ESTIMATE — NOT AN OFFICIAL GRADE`).
2. **Never merge Profile A and Profile B:**
   - **Profile A** (6-component relative grading): Attendance 5%, Lecture/Lab Quiz 10%, Post-Class Quiz 5%, Contests Best 3 of 4 15%, Mid-sem 25%, End-sem 40%.
   - **Profile B** (Curriculum CIE/SEE patterns): Integrated (Theory IA 30, PLA 10, ABL 5, Lab CIE 5; SEE 50), Non-Integrated (Theory IA 40, ABL 10; SEE 50), Laboratory (PLA 30, Lab CIE 20; SEE 50), and CIE-Only 100 (e.g., Communication Skills, IKS, MNCC).
   - Keep course-to-profile assignment configurable (`assessmentProfileId`) and mark unconfirmed mappings `provisional`.
3. **Exact Attendance Conversion (Profile A):**
   - `< 75%` → `0`, `75% to <80%` → `1`, `80% to <85%` → `2`, `85% to <90%` → `3`, `90% to 100%` → `5`. (No 4-mark band.)
4. **Missing/Upcoming Assessments ≠ Zero:**
   - `not_entered`, `upcoming`, `exempt`, and `not_applicable` must never be treated as `0` marks earned.
   - Distinguish `confirmedScore`, `projectedScore`, `remainingWeight`, `maxAchievableScore`, and `unknownCount`.
5. **Best 3 of 4 Contests:**
   - Only `completed`, `expected`, and (policy-permitted) `absent` entries participate.
   - Never label a contest definitively dropped while future/unknown contests remain or on unbreakable ties.
6. **PP (Permitted to Proceed) Exclusion:**
   - Model as `creditType: 'non_credit'` (`credits: null` or excluded). Never include PP courses in SGPA/CGPA numerators or denominators.
7. **Precision:** Preserve full floating-point precision internally; round only at display via `src/engine/formatting.ts` unless a verified policy specifies intermediate rounding.
