# Calculation Engine Specification

All academic calculations live in pure, deterministic TypeScript modules under `src/engine/` with zero React or browser dependencies.

## 1. Modules

- `src/engine/formatting.ts`: Shared precision constant (`CALCULATION_EPSILON = 1e-9`) and display rounding helpers (`formatScore`, `formatGpa`, `formatPercentage`). Internal values preserve full IEEE-754 floating-point precision until display or explicit policy rounding.
- `src/engine/attendance.ts`: Exact discrete conversion for Profile A (`<75% -> 0`, `75–79.99% -> 1`, `80–84.99% -> 2`, `85–89.99% -> 3`, `90–100% -> 5`). Rejects `< 0` and `> 100`.
- `src/engine/assessment-status.ts`: Status semantics (`not_entered`, `upcoming`, `expected`, `completed`, `absent`, `exempt`, `not_applicable`) and input validation (`maximumMarks > 0`, `0 <= marksObtained <= maximumMarks`).
- `src/engine/contest-selection.ts`: Normalizes each eligible contest (`marksObtained / maximumMarks`) before descending sort, selects best 3 of 4 (`5%` weight each when total contest weight is `15%`), detects cutoff ties neutrally (`tied_neutral`), and never marks a contest definitively dropped while pending/upcoming entries remain.
- `src/engine/cie-see.ts`: Computes CIE and SEE subtotals for Profile B patterns (`cie_see_integrated`, `cie_see_non_integrated`, `cie_see_laboratory`, `cie_only_100`) and runs configurable provisional 40% category checks labeled `NEEDS_CONFIRMATION`.
- `src/engine/weighted-score.ts`: Aggregates `confirmedScore`, `projectedScore`, `remainingWeight`, `unenteredWeight`, `applicableMaxWeight`, `maxAchievableScore`, and `unknownCount`.
- `src/engine/grade-conversion.ts`: Applies configured `roundingPolicy` (`none` by default) and `boundaryPolicy` (`lower_inclusive` or `both_inclusive_closed_top`). Returns no invented grade when `mode === 'none'`.
- `src/engine/sgpa.ts`: `SGPA = Σ(credits × gradePoint) / Σ(credits)` for graded courses only; excludes `non_credit` (`PP`) courses and incomplete grades; separates `confirmedSgpa` and `projectedSgpa`.
- `src/engine/cgpa.ts`: Course-level cumulative credit weighting across semesters with configurable `repeatCoursePolicy` (`latest_attempt_replaces`, `best_attempt_replaces`, `include_all_attempts`) and `failedCoursePolicy`.
- `src/engine/target-calculator.ts`: Computes required percentage and raw marks for subject targets, SGPA targets, and CGPA targets; classifies outcomes into `already_achieved`, `achievable`, `achievable_near_max`, `impossible`, and `indeterminate`.
- `src/engine/scenario-comparison.ts`: Generates `conservative` (60%), `expected` (75%), and `optimistic` (90%) projections for pending assessments without altering confirmed marks.
