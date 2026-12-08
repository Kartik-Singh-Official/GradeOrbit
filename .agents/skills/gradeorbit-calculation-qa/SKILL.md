---
name: gradeorbit-calculation-qa
description: Verification and boundary-testing checklist for GradeOrbit's pure calculation engine. Read before editing src/engine/ or adding calculation tests.
---

# GradeOrbit Calculation QA Checklist

Before changing any file in `src/engine/`, review `docs/calculation-engine.md` and `docs/qa-and-testing.md`, then ensure all checks below pass via `npm test`.

## Required Test Coverage

1. **Attendance Boundaries:**
   - Test `0`, `74.99`, `75`, `79.99`, `80`, `84.99`, `85`, `89.99`, `90`, `100` plus negative (`-1`) and over-100 (`100.01`) validation errors.
2. **Assessment Statuses & Weights:**
   - Test `not_entered`, `upcoming`, `expected`, `completed`, `absent`, `exempt`, `not_applicable`.
   - Test zero marks, full marks, decimals, varied `maximumMarks`, and invalid negative / over-max values.
   - Verify `confirmedScore` excludes `expected`, while `projectedScore` includes `expected`.
3. **Contest Selection (Best 3 of 4):**
   - 4 distinct completed scores, 4 equal scores, tied lowest scores, 1/2/3 completed contests, expected future marks, upcoming not treated as 0, absent handling, and differing per-contest `maximumMarks`.
4. **CIE/SEE & Eligibility:**
   - Integrated, Non-Integrated, Laboratory, and CIE-Only totals.
   - Configurable 40% category checks marked `NEEDS_CONFIRMATION` (never claiming official eligibility).
5. **SGPA & CGPA Invariants:**
   - Adding a `PP` (`non_credit`) course leaves SGPA and CGPA unchanged.
   - Adding a graded course whose grade point equals the current GPA preserves GPA within epsilon.
   - Higher grade point in a positive-credit course never lowers GPA.
   - Course order does not affect SGPA or CGPA.
   - Course-level CGPA across semesters matches credit-weighted combination of semester SGPAs when the same courses are included.
   - Empty graded course set returns `null` (no `NaN` / division by zero).
6. **Grade Conversion & Target Planner:**
   - Boundaries tested at `threshold - 0.01`, `threshold`, `threshold + 0.01` under inclusive (`>=`) and exclusive policies.
   - Targets classified accurately as `already_achieved`, `achievable`, `achievable_near_max`, `impossible`, or `indeterminate`. Never emit required marks > component max as achievable.
