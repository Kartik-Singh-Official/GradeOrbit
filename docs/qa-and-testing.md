# QA & Testing Report

## 1. Automated Verification Summary

All quality gates were executed after the final code edit:

| Gate | Command | Scope | Result |
|---|---|---|---|
| TypeScript | `npm run typecheck` | Strict `tsc -b --noEmit` across `src/` | **Passed** (0 errors) |
| Linter | `npm run lint` | ESLint across project (`@typescript-eslint/no-explicit-any: error`) | **Passed** (0 errors, 0 warnings) |
| Unit & Component Tests | `npm test` | 8 test files (engine boundaries, invariants, persistence, React UI) | **Passed** (45 / 45 tests) |
| Production Build | `npm run build` | `tsc -b && vite build` into `dist/` | **Passed** (`dist/index.html`, CSS `32.54 kB`, JS `472.59 kB`) |
| E2E & WCAG 2.2 AA | `npm run test:e2e` | Playwright (`desktop-chromium` + `mobile-chromium`) + `@axe-core/playwright` | **Passed** (6 / 6 tests, 0 console/page errors, 0 axe violations) |

## 2. Test Coverage Breakdown

- **Attendance Boundaries (`src/engine/__tests__/attendance.test.ts` — 13 tests):** `0%`, `74.99%`, `75%`, `79.99%`, `80%`, `84.99%`, `85%`, `89.99%`, `90%`, `100%`, `< 0%`, `> 100%`, `upcoming`, `expected`. Confirms no 4-mark band exists.
- **Contest Best 3 of 4 (`src/engine/__tests__/contest-selection.test.ts` — 6 tests):** Distinct scores, 4 equal scores, tied lowest scores (neutral tie state), 1/2/3 completed contests with upcoming entries not treated as zero or definitively dropped, expected future contests, absent policy (`zero` vs `exclude`), and differing per-contest maximum marks.
- **Weighted Score & CIE/SEE (`src/engine/__tests__/weighted-score.test.ts` — 5 tests):** Empty state, decimals & differing max marks, exempt/not-applicable weights, negative/over-max validation errors, Profile B Integrated / Non-Integrated / Laboratory totals & provisional 40% category checks.
- **Grade Conversion (`src/engine/__tests__/grade-conversion.test.ts` — 3 tests):** No-scale safety (no fabricated grades), threshold boundaries (`89.99 / 90.00 / 90.01`, `79.99 / 80.00`, `39.99 / 40.00`), explicit rounding policy.
- **SGPA & CGPA (`src/engine/__tests__/sgpa-cgpa.test.ts` — 6 tests):** Unequal credits, confirmed vs projected separation, division-by-zero protection, `PP` exclusion invariant, equal-GP preservation invariant, monotonicity & order-independence invariants, and repeat-course replacement policies.
- **Target Planner & Scenarios (`src/engine/__tests__/target-calculator.test.ts` — 3 tests):** Achieved, achievable, near-max, and impossible subject targets, SGPA & CGPA targets, and Conservative/Expected/Optimistic scenario generation.
- **Persistence & Export/Import (`src/services/__tests__/persistence.test.ts` — 5 tests):** Clean empty default workspace, malformed JSON raw backup preservation, unavailable storage fallback, Zod import/export validation & size limits, CSV formula-injection guarding.
- **Component Integration (`src/features/__tests__/components.test.tsx` — 4 tests):** Clean initial state, live attendance & contest input calculation, manual SGPA with `PP` exclusion, and confirmation-gated data reset.
- **Browser E2E & Accessibility (`e2e/gradeorbit.spec.ts` — 6 tests across Desktop & Mobile):** End-to-end 13-step student workflow, reload persistence, JSON export & re-import, WCAG 2.2 AA `axe-core` scans across all 6 routes, and zero horizontal overflow at `320px`, `360px`, `390px`, and `430px`.

## 3. Four-Reviewer Self-Audit Findings

- **Reviewer A (Academic Correctness):** Verified exact discrete attendance mapping (`0/1/2/3/5`), separation of Profile A vs Profile B, `PP` exclusion from SGPA/CGPA numerators and denominators, non-zero handling of upcoming/blank assessments, and no fabricated official grade scale.
- **Reviewer B (Student Experience):** Caught and fixed an issue during component testing where `not_entered` / `upcoming` inputs were initially disabled, preventing direct typing. Now students can type directly into any pending field and status automatically switches to `Completed`.
- **Reviewer C (Software Architecture):** Verified zero React imports in `src/domain/` and `src/engine/`, typed Zod persistence boundary, versioned scheme/profile config, and zero `any` types (`@typescript-eslint/no-explicit-any: error`).
- **Reviewer D (QA & Accessibility):** Caught and fixed a mobile keyboard accessibility violation reported by `axe-core` (`scrollable-region-focusable` on `overflow-x-auto` tables) by adding `tabIndex={0}`, `role="region"`, and descriptive `aria-label` attributes to every scrollable table container.

## 4. Known Lower-Priority Limitations

1. **Single initial academic scheme:** Only SSAHE / SSIT BE 2026 (Semesters 1 & 2, Common IT Group) is bundled; Semesters 3–8 can be added in `src/data/schemes/` or entered manually in CGPA Calculator.
2. **Provisional defaults:** Course-to-profile mappings and SEE 40% category eligibility checks remain provisional pending official institutional confirmation (`docs/academic-questions.md`).
3. **Offline PWA manifest / service worker:** Not added in MVP; the static bundle works client-side once loaded, and `localStorage` persists locally.
