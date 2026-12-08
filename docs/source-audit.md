# Source Audit — GradeOrbit

> Audit completed prior to modifying application code. All observations below are grounded in direct inspection of the repository, the existing `index.html` prototype, the three supplied source photographs, and `GradeOrbit_Master_Build_Prompt.md`.

## 1. Repository & Tooling State

- **Workspace path:** `/Users/karhiksingh/GradeOrbit`
- **Git state:** Initialized on branch `main` with no commits yet. Untracked files at start: `GradeOrbit_Master_Build_Prompt.md`, `index.html`.
- **Runtime & package manager:** Node.js `v24.21.0`, npm `11.19.0`, pnpm available. No `package.json` or lockfile existed initially.
- **Preservation note:** The original `index.html` prototype was audited line-by-line and preserved in git history / reference; we will build the full React + TypeScript + Vite application while ensuring the original prototype concepts are honored and its bugs corrected. (Or if `index.html` is replaced as Vite's entry point, we preserve a copy or commit/archive `docs/legacy-prototype-index.html` so zero user work is lost! Let's archive the original `index.html` to `reference/legacy-prototype.html` before Vite uses `index.html`!)

---

## 2. Line-by-Line Audit of `index.html` (529 lines)

### 2.1 Useful Existing UI & User Flows
- **Header & subject preset selector** (`index.html:254-272`): Displays title, scheme subtitle, and a `<select id="subjectSelect">` preset switcher.
- **Score banner** (`index.html:274-280`): Prominently surfaces total weighted score out of 100 and an estimated grade badge above the fold.
- **6-card assessment grid** (`index.html:282-368`): Clean two-column responsive CSS grid (`minmax(340px, 1fr)`) with individual cards for Attendance (5%), Lecture/Lab Quiz (10%), Post-Class Quiz (5%), Contests Best 3 of 4 (15%), Mid-semester (25%), and End-semester (40%).
- **Breakdown table** (`index.html:370-418`): Tabular summary showing Component, Max Weight, and Weighted Marks with `tabular-nums` alignment and a Total row.

### 2.2 Assessment Inputs & Weights in Prototype
- Attendance (`attendance`, weight 5%), Lecture/Lab Quiz (`labQuiz`, weight 10%), Post-Class Quiz (`postQuiz`, weight 5%), Contests 1–4 (`c1`–`c4`, weight 15%, best 3 of 4), Mid-semester (`midSem`, weight 25%), End-semester (`endSem`, weight 40%). Total = 100%.

### 2.3 Critical Bugs & Gaps Identified
1. **Incorrect Attendance Conversion (`index.html:435-441`):**
   - Prototype returns: `>=90 -> 5`, `>=85 -> 4`, `>=80 -> 3`, `>=75 -> 2`, `<75 -> 0`.
   - **Supplied Slide (`media_1796670330250_b70d6c4a.jpg`) specifies:** `90%–100% -> 5`, `85%–89% -> 3`, `80%–84% -> 2`, `75%–79% -> 1`, `Below 75% -> 0`. There is NO 4-mark band. The prototype overstates 75–89% attendance by +1 mark.
2. **Unverified Hard-Coded Letter Grade Boundaries (`index.html:443-451`):**
   - Prototype hard-codes `O >= 90`, `A+ >= 80`, `A >= 70`, `B+ >= 60`, `B >= 50`, `P >= 40`, `F < 40`.
   - The supplied slide states *Evaluation Scheme (Relative Grading)* and provides **no** letter-grade thresholds or grade-point mappings. Hard-coding these as authoritative violates evidence rules.
3. **Assumed Input Maximums & Zero Defaults (`index.html:291-365`, `453-457`):**
   - Every assessment input hard-codes `max="100"` and defaults to `value="0"`. `clamp()` silently converts empty/`NaN` inputs to `0` (`if (isNaN(n)) return 0`).
   - This silently treats blank, upcoming, and incomplete assessments as zero, distorting current progress and failing to support custom component maximum marks (e.g., mid-sem out of 50 or quiz out of 20).
4. **Preset Sample Marks Loaded on Startup (`index.html:422-431`, `526`):**
   - Prototype loads `python` preset (`c1: 80, c2: 64.4, c3: 84, midSem: 87.67`) automatically on page load, which looks like a real student's personal marks. Also includes `tc` (Technical Communication) which differs from the Semester 1 sheet (`Communication Skills`).
5. **Contest Best-3 Logic & Incomplete Contests (`index.html:466-488`):**
   - Always sorts all 4 inputs (with blank/upcoming treated as `0`) and labels `sorted[3]` as `"Dropped"` (`index.html:475-486`).
   - When Contest 4 is upcoming/blank (`0`), it marks Contest 4 as `"Dropped"` even though it hasn't happened yet, and when fewer than 3 contests exist it averages with zeros instead of showing partial status. Ties are broken arbitrarily by `Array.prototype.sort` stability without indicating ties.
6. **Missing CIE/SEE Curriculum Assessment Profile (Profile B):**
   - Prototype only implements the 6-component relative-grading slide (Profile A) and ignores the CIE (50) + SEE (50) structures (Integrated, Non-Integrated, Laboratory, and CIE-only 100-mark courses) shown in the Semester 1 & 2 scheme sheets.
7. **Missing SGPA, CGPA, Credits, and PP Handling:**
   - Prototype calculates a single subject score only. It has no semester course catalog, credit weights, `PP` (Permitted to Proceed / non-credit) exclusion, SGPA, CGPA, or target planner.
8. **Missing Validation, Persistence, Accessibility & Mobile Polish:**
   - No `localStorage` persistence or JSON/CSV export/import.
   - No inline error feedback for out-of-range values (silently clamped).
   - Contest sub-labels (`<span>Contest 1 <em>...</em></span>`) lack explicit `<label for="...">` associations (`index.html:326-341`).
   - Uses `minmax(340px, 1fr)` on `.grid` (`index.html:137`) with `2rem` body/container padding, which causes horizontal overflow on 320px–360px mobile viewports.

---

## 3. Audit of Supplied Photographs

### 3.1 Semester 1 Curriculum (`media_1796670315659_76b4e225.jpg`)
- **Institution:** Sri Siddhartha Academy of Higher Education (SSAHE), Tumakuru / Sri Siddhartha Institute of Technology (SSIT), Tumakuru.
- **Scheme:** UG, BE 2026 Scheme of Teaching and Examination (NEP, 160 Credits) — Common for IT Programs `[CSE / ISE / CSE (DS) / AIML / CSE (CY) / CSE (AIML)]`, 1st Semester (AY 2026–27).
- **Courses verified from photo:**
  1. `26SSMA101` — Discrete Mathematical Foundations (ASC, MA, 4 credits, CIE 50, SEE 50, Total 100)
  2. `26SSCS102` — Python Programming Foundations (ESC, CS, 3 credits, CIE 50, SEE 50, Total 100)
  3. `26SSCS103` — Web Essentials (ESC, CS, 3 credits, CIE 50, SEE 50, Total 100)
  4. `26SSCS104` — Computer Fundamentals (ESC, CS, 4 credits, CIE 50, SEE 50, Total 100)
  5. `26SSCS105` — Python Programming Foundations Lab (ESCL, CS, 1 credit, CIE 50, SEE 50, Total 100)
  6. `26SSCS106` — Web Essentials Lab (ESCL, CS, 1 credit, CIE 50, SEE 50, Total 100)
  7. `26HSIE107` — Industrial Economics (HSC, HS, 2 credits, CIE 50, SEE 50, Total 100)
  8. `26HSCK108` — Communication Skills (HSC, HS, 1 credit, **CIE 100, SEE —, Total 100**)
  9. `26HSIK109` — Indian Knowledge System (HSC, HS, 1 credit, **CIE 100, SEE —, Total 100**)
  10. `26HSCI110` / `26HSC1110` — Constitution of India (HSC MNCC, Any, **PP / non-credit**, **CIE 100, SEE —, Total 100**) — *Code characters (`CI` vs `C1`) small in photograph; flagged `NEEDS_CONFIRMATION`.*
- **Totals shown:** 20 Credits, 630 Teaching Hrs, 650 CIE, 350 SEE, 1000 Total. (7 courses × 50 SEE = 350; 7 × 50 + 3 × 100 = 650 CIE — exact arithmetic match!)

### 3.2 Semester 2 Curriculum (`media_1796670324212_95141417.jpg`)
- **Courses verified from photo:**
  1. `26SSMA201` — Probability and Statistics (ASC, MA, 4 credits, CIE 50, SEE 50, Total 100)
  2. `26SSCS202` — Data Structures and Algorithms (ESC, CS, 3 credits, CIE 50, SEE 50, Total 100)
  3. `26SSCS203` — Front End Development (PSC, CS, 4 credits, CIE 50, SEE 50, Total 100)
  4. `26SSCS204` — Java Programming Foundations (PSC, CS, 3 credits, CIE 50, SEE 50, Total 100)
  5. `26SSET205` — Generative AI for Everyone (ETC, Any, 3 credits, CIE 50, SEE 50, Total 100)
  6. `26SSCS206` — Data Structures and Algorithms Lab (PSCL, CS, 1 credit, CIE 50, SEE 50, Total 100)
  7. `26SSCS207` — Java Programming Foundations Lab (PSCL, CS, 1 credit, CIE 50, SEE 50, Total 100)
  8. `26SSPBL208` — Idea Lab (PSCL, CS, 1 credit, CIE 50, SEE 50, Total 100)
  9. `26HSEN209` — Environmental Studies (HSC MNCC, HS, **PP / non-credit**, **CIE 100, SEE —, Total 100**)
- **Totals shown:** 20 Credits, 630 Teaching Hrs, 500 CIE, 400 SEE, 900 Total.

### 3.3 Assessment Presentation (`media_1796670330250_b70d6c4a.jpg`)
- Heading: `Evaluation Scheme (Relative Grading):`
- Components & weightages:
  - Lecture/Lab → Attendance: `5%`
  - Lecture/Lab → Quiz / Coding: `10%`
  - Post Class → Quiz / Coding: `5%`
  - Exams → Contests (Best 3 of 4): `15% (5% each)`
  - Exams → Mid-sem: `25%`
  - Exams → End-sem: `40%`
- Attendance table (`Attendance : 5%`):
  - Below 75% → `0`
  - 75% – 79% → `1`
  - 80% – 84% → `2`
  - 85% – 89% → `3`
  - 90% – 100% → `5`
- **Uncertainties:** Does not specify which courses in Sem 1/Sem 2 use this 6-component relative-grading layout vs. the CIE/SEE patterns from the scheme PDF, nor does it provide letter-grade cutoffs or grade points.

---

## 4. Short Execution Plan

1. **Archive prototype & bootstrap project:** Preserve original `index.html` in `reference/legacy-prototype.html`; initialize Vite + React 19 + TypeScript + Tailwind CSS v4 + Zod + React Hook Form + Vitest + Testing Library + Playwright + `@axe-core/playwright`.
2. **Academic domain & data layer:** Author `src/domain/` types and `src/data/` scheme/profile/grade-scale configurations, plus `docs/academic-evidence-register.md`, `docs/academic-questions.md`, `docs/academic-rules.md`, and `docs/data-model.md`.
3. **Pure calculation engine + unit tests:** Build `src/engine/` modules (`attendance.ts`, `assessment-status.ts`, `weighted-score.ts`, `contest-selection.ts`, `cie-see.ts`, `grade-conversion.ts`, `sgpa.ts`, `cgpa.ts`, `target-calculator.ts`, `scenario-comparison.ts`, `formatting.ts`) and verify every boundary & invariant with Vitest before building UI.
4. **Design system & shell:** Create crisp academic precision UI tokens, accessible reusable primitives, and responsive desktop/mobile navigation.
5. **Core product features:** Implement Overview Dashboard, Marks Predictor (supporting Profile A and Profile B independently), SGPA Calculator, CGPA Calculator, Target Planner & Scenarios, Settings / Policy Editor, and local persistence + JSON/CSV import/export + Demo Mode.
6. **QA, E2E, Accessibility & Docs:** Write component tests, Playwright E2E + axe-core checks across mobile (320px+) and desktop, verify production build, perform 4-reviewer audit, and finalize all 12 documentation deliverables.
