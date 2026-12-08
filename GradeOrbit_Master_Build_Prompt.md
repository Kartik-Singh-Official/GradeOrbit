  # GradeOrbit — Master End-to-End Build Prompt for Google Antigravity

> **Product name:** GradeOrbit  
> **Tagline:** Know where you stand. Plan where you're going.  
> **Product description:** A student-first academic performance planner for estimating subject marks, SGPA, CGPA, and the marks required to reach academic goals.  
> **Initial academic configuration:** SSAHE / Sri Siddhartha Institute of Technology, Tumakuru — BE 2026 scheme, AY 2026–27.  
> **Build target:** A polished, responsive, reliable web application, initially frontend-only and privacy-first.

---

## 0. Your mission and operating mode

You are the complete product and engineering team responsible for delivering **GradeOrbit**. Work as a senior product manager, academic-rules analyst, product designer, frontend architect, TypeScript engineer, QA engineer, accessibility specialist, and release engineer.

The goal is to deliver a working, tested, maintainable product—not just a mockup, plan, or code sample.

### Core operating rules

1. **Inspect before changing anything.** Inspect the current workspace, project files, Git state, package manager, installed Antigravity skills, and all user-provided source material before editing.
2. **Preserve existing work.** Do not delete, overwrite, reset, or replace useful user files. Do not run destructive Git or filesystem commands. If a proposed change risks losing existing work, stop and explain the risk before proceeding.
3. **Build in stages, but complete the build.** Create a short execution plan, then proceed through implementation, testing, and local verification without stopping after the planning stage.
4. **Do not block on missing academic policy.** Implement the application so verified and provisional grading rules are configurable. When a rule is unknown, label it as unknown and never invent an official answer.
5. **Mathematical correctness outranks visual polish.** Calculation logic must be isolated, deterministic, documented, and thoroughly tested before the UI is considered complete.
6. **Do not use AI or machine learning to calculate grades.** All scores, grade conversions, SGPA, CGPA, and target calculations must use deterministic formulas.
7. **No false official claims.** GradeOrbit is an independent student utility unless the institution formally authorizes it. Do not imply that it is an official SSAHE application or that estimates are official university results.
8. **Use existing tools and skills intelligently.** Inspect what is already installed. Add only missing, relevant skills. Do not install duplicate or unrelated skills.
9. **Do not silently deploy or publish.** Build and verify locally. Prepare deployment configuration and instructions. A production deployment, domain purchase, public release, Git push, or use of paid services requires the owner's explicit approval.
10. **Keep the owner informed.** Summarize important decisions, assumptions, test results, and blockers. Do not ask questions that can be safely resolved through a clearly labelled configurable assumption.

### Definition of done

The task is complete only when:

- The application runs locally.
- The core user journeys work on mobile and desktop.
- All core calculation functions have automated unit tests.
- Critical user journeys have browser-level tests.
- Academic assumptions and unknowns are visible in the product and documented.
- No calculation silently treats a blank or upcoming assessment as zero.
- The application persists and restores student data safely on the same device.
- The build passes linting, type checking, tests, and production build checks.
- A README explains setup, scripts, academic configuration, assumptions, and deployment.
- A final handoff report lists completed features, tests run, known limitations, and next steps.

---

# 1. Product identity and positioning

## 1.1 Name

Use the product name **GradeOrbit** throughout the project.

**Tagline:** “Know where you stand. Plan where you're going.”

**One-line description:** “Your academic performance, projected clearly.”

Before public launch, the owner should check name, domain, and trademark availability. Do not claim that the name is legally cleared.

## 1.2 Product principles

- **Clarity:** Students must understand how every displayed number was calculated.
- **Control:** Students can change assumptions and compare scenarios.
- **Honesty:** An estimate must never look like an official result.
- **Accuracy:** Credit weighting, assessment weights, grade mappings, and edge cases must be correct.
- **Low friction:** No account should be required for the MVP.
- **Privacy:** Student marks should remain on the student's device unless the student explicitly exports them.
- **Maintainability:** Academic schemes and grading profiles must be data, not hard-coded UI logic.
- **Extensibility:** Future semesters, programmes, and revised academic schemes should be addable without rewriting the calculation engine.

## 1.3 Target users

Primary users are undergraduate students who want to:

- Estimate subject marks before results are published.
- Understand how internal assessments affect their final subject score.
- Estimate subject grades and semester SGPA.
- Track CGPA across multiple semesters.
- Understand what marks they need in upcoming assessments.
- Compare conservative, expected, and optimistic academic scenarios.

Secondary users may include class representatives or academic coordinators who help verify academic configuration. Do not build an administrative portal in the MVP.

---

# 2. Source material and evidence rules

Inspect all supplied files and images in the workspace. The known source files include:

- `image(1).webp` — first-semester curriculum photograph.
- `image(2).webp` — second-semester curriculum photograph.
- `image(3).webp` — assessment weights and attendance conversion slide.
- `index.html` — previous Grade Calculator prototype.
- `Pasted text.txt` — installed Antigravity skills inventory.

If the files have different names or are stored in a different location, locate them before making assumptions.

## 2.1 Evidence hierarchy

Use this hierarchy when deciding academic rules:

1. Source documents and screenshots supplied by the owner.
2. A later official academic document explicitly supplied by the owner.
3. A rule explicitly confirmed by an authorized academic representative and recorded in the project documentation.
4. Clearly labelled provisional assumptions for demonstration only.

Do not use a generic internet grade scale as a substitute for the institution's official grading policy.

## 2.2 Maintain an academic evidence register

Create `docs/academic-evidence-register.md` with these columns:

| Rule or data item | Source | Status | Confidence | How the application handles it |
|---|---|---|---|---|

Use these statuses:

- `VERIFIED_FROM_SOURCE`
- `NEEDS_CONFIRMATION`
- `PROVISIONAL_ASSUMPTION`
- `NOT_IMPLEMENTED`

Every unverified academic rule must have a visible warning in the relevant calculator screen and a corresponding entry in `docs/academic-questions.md`.

## 2.3 Required source audit

Audit `index.html` line by line. Identify and document:

- Existing useful UI and user flows.
- Existing assessment inputs and weights.
- The incorrect attendance conversion.
- Hard-coded grade boundaries that are not verified by the supplied evidence.
- Assumed input maximums and defaults.
- Preset sample marks that could be mistaken for a real student's marks.
- Contest best-three logic and its treatment of incomplete contests.
- Missing SGPA and CGPA logic.
- Missing credit handling and PP-course handling.
- Missing validation, persistence, accessibility, and mobile behaviour.

Do not blindly port the old JavaScript. Preserve useful concepts, not its mistakes.

---

# 3. Verified initial academic configuration

The initial scheme is the SSAHE / Sri Siddhartha Institute of Technology BE 2026 scheme, AY 2026–27. The supplied curriculum photographs show 20 graded credits in Semester 1 and 20 graded credits in Semester 2. Confirm every course code, title, and credit visually against the screenshots during implementation.

The common IT programme families shown in the source include:

- CSE
- ISE
- CSE (DS)
- AIML
- CSE (CY)
- CSE (AIML)

The first release may share the same initial course catalogue where the supplied scheme states that these programmes use the common IT curriculum. Keep the programme dimension in the data model in case a later scheme introduces differences.

## 3.1 Semester 1 — AY 2026–27

| Course code | Course title | Credits |
|---|---|---:|
| 26SSMA101 | Discrete Mathematical Foundations | 4 |
| 26SSCS102 | Python Programming Foundations | 3 |
| 26SSCS103 | Web Essentials | 3 |
| 26SSCS104 | Computer Fundamentals | 4 |
| 26SSCS105 | Python Programming Foundations Lab | 1 |
| 26SSCS106 | Web Essentials Lab | 1 |
| 26HSIE107 | Industrial Economics | 2 |
| 26HSCK108 | Communication Skills | 1 |
| 26HSIK109 | Indian Knowledge System | 1 |
| 26HSC1110 | Constitution of India | PP / non-credit |

Graded-credit total: **20**. The course code for Constitution of India must be visually rechecked against the original image because the photograph is small and the printed characters may be easy to misread. Do not silently normalize or invent a code.

## 3.2 Semester 2 — AY 2026–27

| Course code | Course title | Credits |
|---|---|---:|
| 26SSMA201 | Probability and Statistics | 4 |
| 26SSCS202 | Data Structures and Algorithms | 3 |
| 26SSCS203 | Front End Development | 4 |
| 26SSCS204 | Java Programming Foundations | 3 |
| 26SSET205 | Generative AI for Everyone | 3 |
| 26SSCS206 | Data Structures and Algorithms Lab | 1 |
| 26SSCS207 | Java Programming Foundations Lab | 1 |
| 26SSPBL208 | Idea Lab | 1 |
| 26HSEN209 | Environmental Studies | PP / non-credit |

Graded-credit total: **20**.

## 3.3 Course data rules

- PP means “Permitted to Proceed” in the supplied scheme. It is not a grade-bearing credit course in the listed semester structure.
- PP courses may appear in the timetable/course list but must be excluded from the SGPA and CGPA denominator and numerator.
- Do not represent PP as a numeric credit value of zero if doing so creates invalid GPA rows. Prefer an explicit course-credit type such as `graded` or `non_credit`.
- Do not assume every future course is graded or credit-bearing.
- Use stable course IDs internally. Keep course code, title, credits, course category, scheme version, programme applicability, and assessment profile as data fields.
- Do not duplicate course metadata inside UI components.

---

# 4. Academic assessment profiles

The source material contains two different assessment structures. The product must support both without merging them or claiming that they are interchangeable.

## 4.1 Profile A — Relative-grading presentation with six weighted components

The supplied assessment presentation gives the following 100-point weighted structure:

| Component | Weight |
|---|---:|
| Attendance | 5% |
| Lecture/lab quiz or coding | 10% |
| Post-class quiz or coding | 5% |
| Contests — best 3 of 4 | 15% |
| Mid-semester | 25% |
| End-semester | 40% |
| **Total** | **100%** |

### Attendance conversion — use the exact supplied table

| Attendance percentage | Attendance marks out of 5 |
|---|---:|
| Below 75% | 0 |
| 75% to below 80% | 1 |
| 80% to below 85% | 2 |
| 85% to below 90% | 3 |
| 90% to 100% | 5 |

Implement these discrete values exactly. There is no 4-mark attendance band in the supplied table.

**Known bug in the old prototype:** its `getAttendanceMarks` function returns 2 for 75–79%, 3 for 80–84%, and 4 for 85–89%. This is wrong according to the supplied slide. Correct it in the new implementation and write boundary tests for every band.

The weighted score contribution for attendance is the discrete attendance mark out of 5. Do not multiply the attendance percentage directly by 5.

### Other weighted components

For a component with raw marks:

`weightedContribution = (marksObtained / maximumMarks) * componentWeight`

Validate that:

- `maximumMarks > 0`.
- `marksObtained >= 0`.
- `marksObtained <= maximumMarks` unless a documented scaling rule says otherwise.
- A blank field remains unknown, not zero.
- A future/upcoming assessment remains pending, not zero.
- An actual absence or zero is only treated as zero when the student explicitly records it and the relevant academic rule permits that treatment.

### Contests — best 3 of 4

- There are four possible contest scores.
- Only the best three eligible contest scores contribute to the 15% contest component.
- Distinguish `upcoming`, `not_entered`, `completed`, `absent`, and `not_applicable` states.
- A missing or upcoming contest must not be silently treated as zero.
- When fewer than three contest scores are available, show the score from available completed/expected entries and clearly explain how many contest entries are still unknown.
- When all four are eligible, calculate the best three and identify the excluded score.
- Tied scores must be handled deterministically. If tied scores do not affect the total, show a neutral tie state rather than implying one contest was academically dropped by policy.
- Permit students to enter expected scores for upcoming contests. Clearly distinguish expected from confirmed scores.
- Do not label the currently lowest result as definitively dropped while a future contest could change the ranking.

## 4.2 Profile B — CIE / SEE scheme from the curriculum

The supplied semester curriculum shows CIE 50 marks, SEE 50 marks, total 100 marks for the relevant graded courses.

The document describes these assessment patterns:

### Integrated course

- Theory IA: 30 marks.
- PLA: 10 marks.
- ABL: 5 marks.
- Lab CIE: 5 marks.
- CIE total: 50 marks.
- SEE: 50 marks.

### Non-integrated course

- Theory IA: 40 marks.
- ABL: 10 marks.
- CIE total: 50 marks.
- SEE: 50 marks.

### Laboratory course

- PLA: 30 marks.
- Lab CIE: 20 marks.
- CIE total: 50 marks.
- SEE: 50 marks.

The curriculum includes a note about minimum 40% in each applicable evaluation category for SEE eligibility. The wording visible in the photo is not sufficiently clear to safely assign every eligibility category to every course type. In particular, the note adjacent to non-integrated courses appears to refer to PLA and Lab CIE even though those components are not listed in the non-integrated breakdown.

**Implementation rule:** model the supplied categories and maximum marks, but make the exact SEE-eligibility category mapping configurable and mark it `NEEDS_CONFIRMATION`. Never claim a student is officially eligible or ineligible for SEE until the applicable categories are verified.

## 4.3 Profile mapping must remain unresolved until verified

The source material does not conclusively establish which individual subjects use Profile A and which use the CIE/SEE profiles.

Therefore:

- Do not automatically apply Profile A to every course.
- Do not add Profile A weights to CIE/SEE marks.
- Do not double-count assessments.
- Create course-level `assessmentProfileId` configuration.
- Allow a profile to be marked `provisional` or `verified`.
- Include a clearly worded explanation when a course is using a provisional profile.
- Keep profile assignment editable in the academic configuration rather than buried in components.

## 4.4 Assessment status model

Support at least:

- `not_entered`
- `upcoming`
- `expected`
- `completed`
- `absent`
- `exempt`
- `not_applicable`

The calculation engine must define how each state participates in a current score, projected score, and remaining-marks calculation. Do not collapse these states into a single number.

Show separate values where useful:

- Confirmed weighted score so far.
- Projected weighted score including expected marks.
- Remaining possible weight.
- Maximum possible final score.
- Missing/unknown data count.

---

# 5. Grade conversion and relative-grading safeguards

The supplied source material does not provide an authoritative complete grade-boundary and grade-point table. Relative grading also means a fixed percentage-to-letter-grade table may not represent the official result.

## 5.1 Required grade modes

Implement these modes:

### A. Verified grade scale

Used only when the owner supplies or confirms the official grade conversion rule.

The configuration must include:

- Grade label (for example, O, A+, A, etc., only where verified).
- Minimum score boundary.
- Maximum score boundary if the scale uses ranges.
- Grade point.
- Pass/fail designation.
- Boundary inclusivity.
- Rounding rule, if specified.
- Effective academic year and version.
- Source / verification note.

Do not pre-populate an official table from convention or guesswork.

### B. Assumed / provisional grade scale

- Allow a student to select a clearly labelled provisional scale.
- Keep assumptions editable.
- Display a visible badge or text: `ESTIMATE — NOT AN OFFICIAL GRADE`.
- Include the exact scale used in the result details.
- Support conservative, expected, and optimistic scenarios if suitable.

### C. Manual grade-point entry

- Allow an individual course to use a student-entered expected grade or grade point.
- Clearly mark it as manually estimated.
- Validate grade points against the currently selected configurable scale or allowed numeric range.

## 5.2 Grade-boundary behaviour

- Make boundary inclusivity configurable.
- Do not round a score before grade conversion unless the verified academic rule specifies that rounding stage.
- Display score precision separately from grade classification.
- Keep calculation precision internally; round for display only according to documented presentation rules.
- Show the conversion table used when a student asks “How was this grade calculated?”

## 5.3 No official-looking fabricated outputs

When no grade scale is configured:

- The application may show weighted subject marks.
- It may show a GPA calculation only if the student manually supplies grade points.
- It must not invent letter grades or official grade points.
- It must explain what missing policy prevents a definitive SGPA estimate.

---

# 6. Calculation engine requirements

All calculation logic must live in independent, pure TypeScript modules. UI components must not contain academic formulas.

Suggested module boundaries:

- `attendance.ts`
- `assessment-status.ts`
- `weighted-score.ts`
- `contest-selection.ts`
- `cie-see.ts`
- `grade-conversion.ts`
- `sgpa.ts`
- `cgpa.ts`
- `target-calculator.ts`
- `scenario-comparison.ts`

Use descriptive types and avoid untyped `any` values.

## 6.1 Weighted component score

For standard weighted components:

`componentContribution = (obtained / maximum) * weight`

For Profile A attendance, use the supplied discrete table and contribution out of 5.

For the best-three contest component, derive the normalized score from the three eligible contest entries according to the documented contest policy. If all eligible contest entries have the same maximum, the mean of the best three normalized scores can be multiplied by 15. If maximum marks differ, normalize each entry before sorting and document this method.

The final weighted score is the sum of applicable component contributions, but the engine must preserve a distinction between:

- Completed/confirmed score.
- Expected/projected score.
- Unknown score.
- Maximum achievable score.

Do not represent a partial score as a final score out of 100 without an explicit “so far” or “projected” label.

## 6.2 SGPA

Use the standard credit-weighted formula:

`SGPA = sum(courseCredits * gradePoints) / sum(includedCourseCredits)`

Rules:

- Include only courses that are grade-bearing under the selected academic scheme.
- Exclude PP/non-credit courses.
- Use course credits, not equal subject weights.
- Exclude courses without a usable grade point from the completed/confirmed SGPA denominator, but show them as incomplete. Provide a separate projected SGPA scenario when the student enters expected grades.
- Prevent division by zero.
- Keep failed-course treatment configurable because the supplied source does not establish the institution's exact backlog/repeat rule.
- Keep completed and projected SGPA clearly separate.

## 6.3 CGPA

Use total earned/attempted graded credit weighting as determined by the selected academic policy:

`CGPA = sum(includedCourseCreditsAcrossSemesters * gradePoints) / sum(includedCourseCreditsAcrossSemesters)`

Do not simply average semester SGPAs unless all relevant semester credit totals are identical and the academic policy explicitly permits that shortcut. Prefer course-level cumulative credit weighting so the result remains correct when semesters have different credits.

Support:

- Previous semester grades entered manually.
- Previous semester courses imported from a GradeOrbit export.
- Current semester projected grades.
- Incomplete semesters.
- Non-credit courses.
- Repeated/backlog courses as a configurable policy, not an assumed universal rule.
- Scheme changes between academic years.

## 6.4 Target marks calculator

Support goals such as:

- A target weighted subject score.
- A target grade under the selected grade scale.
- A target SGPA.
- A target CGPA.

For a simple remaining component with a known weight:

`requiredPercentage = ((targetTotal - confirmedContribution) / remainingWeight) * 100`

Convert required percentage to raw marks using that component's actual maximum marks.

For multiple remaining components, provide a transparent calculation method and allow students to vary expected scores for each remaining component.

Classify results:

- Already achieved.
- Achievable.
- Achievable only with full marks / near maximum.
- Not achievable with remaining components.
- Cannot determine because important data is missing.

Never output a required mark above the available maximum as though it were a valid achievable target.

## 6.5 Scenario planner

Support at least three scenario labels:

- Conservative.
- Expected.
- Optimistic.

Let the user vary upcoming assessment marks and instantly see the effect on projected subject score, SGPA, and CGPA.

Do not manufacture probabilities or use machine learning. These are user-defined scenarios, not statistical predictions.

## 6.6 Numeric precision

- Keep full numeric precision through calculations.
- Round only for display unless the verified policy specifies a rounding stage.
- Define a single shared formatting utility for marks, grade points, SGPA, and CGPA.
- Use a documented epsilon/tolerance for floating-point comparisons where necessary.
- Test grade-boundary calculations at values immediately below, exactly on, and immediately above each configured threshold.

---

# 7. Product scope and user journeys

## 7.1 MVP navigation

Use a simple primary navigation:

1. Overview
2. Marks Predictor
3. SGPA Calculator
4. CGPA Calculator
5. Target Planner
6. Settings / Academic Scheme

On mobile, use a compact bottom navigation or a clear mobile menu. Do not squeeze a desktop sidebar onto a small screen.

## 7.2 Overview dashboard

Show:

- GradeOrbit name and tagline.
- Selected programme and academic scheme.
- Current semester.
- Projected SGPA when enough data exists.
- Current cumulative CGPA when enough data exists.
- Number of completed, expected, and missing assessments.
- Quick links to the main calculators.
- A concise assumptions notice.

Do not pre-fill real-looking marks or grades on first use. A fresh user should see a helpful empty state and an optional clearly labelled demo mode.

## 7.3 Marks Predictor

User journey:

1. Choose programme and academic scheme.
2. Choose semester.
3. Select a subject.
4. Load the subject's configured assessment profile.
5. Enter assessment marks, maximum marks, and status.
6. See the weighted breakdown update instantly.
7. See confirmed score, projected score, missing components, and maximum possible score.
8. See an estimated grade only if a grade profile is configured.

Features:

- Subject selector with course code and credits.
- Actual versus expected score controls.
- Clear input labels and maximum marks.
- Assessment status selectors.
- Best-three contest interface with included/excluded indications.
- Attendance slider or numeric percentage field with visible conversion band.
- Weighted score breakdown.
- “How is this calculated?” explanation.
- Clear/reset action with confirmation when it would erase entered data.
- Save scenario locally.

## 7.4 SGPA Calculator

- Load a semester's courses and credits from the academic scheme.
- Allow manual entry of grade points where no official conversion is available.
- Show each course's grade, grade point, credits, and weighted points.
- Explain included and excluded courses.
- Exclude PP courses.
- Show a completed SGPA separately from a projected SGPA.
- Show the formula and calculation breakdown.

## 7.5 CGPA Calculator

- Allow results to be entered semester by semester.
- Support importing a prior GradeOrbit JSON/CSV export where safe and practical.
- Display course and credit weighting.
- Distinguish completed, projected, and incomplete semester data.
- Show CGPA progression only when enough data exists.
- Allow a future semester target scenario.

## 7.6 Target Planner

- Select a course, semester SGPA, or cumulative CGPA target.
- Use current confirmed marks and expected marks.
- Calculate required future marks where mathematically possible.
- Display the remaining assessment weight/credits.
- Explain why a target is impossible or cannot yet be determined.

## 7.7 Settings

Include:

- Programme selection.
- Academic scheme selection.
- Academic year/version.
- Assessment profile.
- Grade conversion profile.
- Display preferences.
- Local data management.
- Export and import.
- Reset all local data.

Before reset, show exactly what will be erased and require confirmation.

---

# 8. Data model and configuration architecture

Use typed, versioned configuration objects. A suggested conceptual model follows; improve it if needed, but document the final model.

## 8.1 Academic scheme

Fields should include:

- `schemeId`
- `schemeName`
- `institutionName`
- `collegeName`
- `academicYear`
- `effectiveFrom`
- `programmes`
- `semesters`
- `version`
- `sourceStatus`

## 8.2 Course

Fields should include:

- `courseId`
- `courseCode`
- `title`
- `credits`
- `creditType` (`graded` or `non_credit`)
- `courseCategory`
- `semesterId`
- `programmeIds`
- `assessmentProfileId`
- `gradeProfileId`
- `verificationStatus`
- `sourceNote`

## 8.3 Assessment profile

Fields should include:

- `profileId`
- `profileName`
- `profileType`
- `version`
- `status` (`verified`, `provisional`, `needs_confirmation`)
- `components`
- `eligibilityRules`
- `notes`

Each assessment component should have:

- `componentId`
- `name`
- `weight` or `maximumMarks`
- `inputType`
- `minimumValue`
- `maximumValue`
- `statusOptions`
- `selectionRule` if relevant
- `isRequired`

## 8.4 Grade profile

Fields should include:

- `gradeProfileId`
- `profileName`
- `version`
- `status`
- `effectiveAcademicYear`
- `roundingPolicy`
- `boundaryPolicy`
- `grades[]`
- `sourceNote`

Each grade entry should include:

- `label`
- `minimumScore`
- `maximumScore`
- `gradePoint`
- `isPassing`

## 8.5 Student local workspace

Persist only the minimum necessary student-entered information:

- Local workspace ID (random, local-only).
- Selected programme and scheme.
- Student-created scenarios.
- Assessment entries and statuses.
- Semester grades.
- Grade conversion preferences.
- Data format version.
- Last updated timestamp.

Do not require name, student ID, phone, email, or login for the MVP.

## 8.6 Versioning and migration

- Academic scheme data must be versioned independently of application releases.
- Saved student scenarios must include the academic scheme and grade-profile version used when created.
- Add a local-data migration strategy.
- Never silently reinterpret old saved marks using a new academic scheme without notifying the user.
- If a migration cannot be performed safely, preserve the original data and give the user an export option.

---

# 9. Recommended technical stack

Use the existing project stack if it is healthy and appropriate. If no suitable application exists, use this default stack:

- **React** — component-based interface.
- **TypeScript** — strict typing for academic data and calculations.
- **Vite** — frontend build tooling.
- **Tailwind CSS** — utility-first styling and design tokens.
- **shadcn/ui** — accessible, customizable UI primitives.
- **Lucide React** — consistent icons.
- **React Hook Form + Zod** — validated forms and schemas, where useful.
- **Vitest** — calculation and component unit tests.
- **Testing Library** — user-centric component tests.
- **Playwright** — browser-level end-to-end tests.
- **axe-core / @axe-core/playwright** — automated accessibility checks.

Do not introduce Redux, a backend, a cloud database, AI APIs, or multiple charting libraries without a clear requirement.

## 9.1 State and persistence

- Prefer a lightweight state solution or React state/context where appropriate.
- Avoid excessive global state.
- Use `localStorage` for small settings and compact data only if the expected data volume is modest; consider IndexedDB if saved scenarios become larger or more complex.
- Wrap storage access behind a small typed persistence service.
- Add schema validation when reading saved data.
- Handle unavailable storage and malformed data gracefully.
- Provide export/import so students can back up their work.

## 9.2 Offline-first and progressive enhancement

The calculator should work without a server after the static application has loaded. Consider PWA installability as a post-MVP enhancement, not a reason to delay the calculator.

## 9.3 Charts

Use charts only when they make academic progress easier to understand. Avoid decorative graphs. Any chart must have readable labels, text alternatives, and a corresponding tabular or textual summary.

---

# 10. Design system and UI quality bar

Use the `frontend-design` and `web-design-guidelines` skills during design and review.

## 10.1 Visual direction

Create a premium, modern, student-friendly academic product. It should feel like a credible student utility, not a generic AI dashboard or a college ERP clone.

Desired qualities:

- Calm, clean, and professional.
- Excellent typography and numeric legibility.
- Strong information hierarchy.
- Comfortable spacing.
- Thoughtful use of colour for status and meaning.
- Responsive cards and tables.
- Clear form focus and validation states.
- Subtle, purposeful animation only.

Avoid:

- Excessive gradients.
- Glassmorphism everywhere.
- Excessively rounded cards.
- Random decorative charts.
- Tiny low-contrast text.
- Large hero areas that push the calculator below the fold.
- Fake profile photos, fake student data, or fake institutional endorsements.

## 10.2 Design tokens

Create reusable tokens for:

- Colour palette and semantic status colours.
- Backgrounds, surfaces, borders, and focus rings.
- Typography scale.
- Spacing scale.
- Border radii.
- Shadows.
- Motion durations and easing.
- Breakpoints.

Use semantic tokens rather than repeated arbitrary CSS values.

## 10.3 Accessibility requirements

Target WCAG 2.2 AA as the design and test goal.

- Semantic HTML.
- Full keyboard navigation.
- Visible focus styles.
- Proper labels and descriptions for every input.
- Error messages announced and associated with fields.
- Sufficient text and control contrast.
- Do not rely on colour alone to communicate status.
- Respect `prefers-reduced-motion`.
- Accessible tables and responsive data views.
- Useful screen-reader labels for charts and controls.
- Touch targets suitable for mobile use.

## 10.4 Mobile-first requirements

Test at minimum:

- 320 px width.
- 360 px width.
- 390 px width.
- 430 px width.
- Tablet width.
- Desktop width.

The core task—select a course, enter marks, understand the estimate—must be easy on a phone. Do not require horizontal scrolling for primary inputs.

---

# 11. Skills and agent tooling

First read `Pasted text.txt` and inspect the live installed skill list in Antigravity. The owner already has relevant skills including:

- `antigravity-guide`
- `agy-customizations`
- `generative_ui`
- `permissioned-github`
- `accidental-data-loss-prevention`

Other listed skills should be used only when their descriptions match the current task. Do not install duplicates.

## 11.1 Additional skills to add if missing

Use the Agent Skills-compatible format where Antigravity supports it. Check current Antigravity guidance and the skills CLI help before installation. If a command syntax differs, use the current documented syntax rather than forcing the examples below.

### Required additional skills

**A. Anthropic — frontend-design**  
Repository: https://github.com/anthropics/skills  
Skill: `frontend-design`  
Purpose: high-quality, intentional frontend design; visual hierarchy, layout, typography, and avoiding generic AI-generated UI.

Suggested install command:

```bash
npx skills add anthropics/skills --skill frontend-design
```

**B. Vercel Labs — react-best-practices**  
Repository: https://github.com/vercel-labs/agent-skills  
Skill: `react-best-practices`  
Purpose: React component performance, rendering, bundle size, and sound implementation patterns.

```bash
npx skills add vercel-labs/agent-skills --skill react-best-practices
```

**C. Vercel Labs — web-design-guidelines**  
Repository: https://github.com/vercel-labs/agent-skills  
Skill: `web-design-guidelines`  
Purpose: audit forms, accessibility, keyboard operation, focus, responsive behaviour, interaction patterns, and UX quality.

```bash
npx skills add vercel-labs/agent-skills --skill web-design-guidelines
```

**D. Vercel Labs — composition-patterns**  
Repository: https://github.com/vercel-labs/agent-skills  
Skill: `composition-patterns`  
Purpose: reusable React component APIs, composition, and avoiding complex boolean-prop components.

```bash
npx skills add vercel-labs/agent-skills --skill composition-patterns
```

### Useful optional skill

**E. Vercel Labs — writing-guidelines**  
Repository: https://github.com/vercel-labs/agent-skills  
Skill: `writing-guidelines`  
Purpose: consistent, clear README, in-app explanations, help text, and technical documentation.

```bash
npx skills add vercel-labs/agent-skills --skill writing-guidelines
```

## 11.2 Testing tools (these are tools/dependencies, not all skills)

Install and configure only when needed by the actual project:

- Playwright Test: https://github.com/microsoft/playwright
- Playwright documentation: https://playwright.dev/docs/intro
- axe-core Playwright integration: https://github.com/dequelabs/axe-core-npm

Typical project dev dependencies:

```bash
npm install -D @playwright/test @axe-core/playwright
npx playwright install
```

Use the existing package manager if the project already uses pnpm, yarn, or bun. Do not create multiple lockfiles.

Playwright is a browser testing framework, not a design skill. Do not claim that installing Playwright alone installs a skill. If using Playwright CLI and it is appropriate for the environment, consult its current documentation; its CLI provides an optional skill-install workflow.

## 11.3 Create two project-specific skills if Antigravity supports them

Create project-local skills in the correct workspace location according to the installed `antigravity-guide` and current Antigravity documentation. `.agents/skills/` is a candidate location only if it is supported by the current installation.

1. **`gradeorbit-academic-domain`**
   - Source-of-truth academic profiles.
   - Attendance conversion.
   - Assessment status rules.
   - Contest best-three logic.
   - Credit and PP rules.
   - Grade uncertainty and no-fabrication policy.
   - Formula and rounding constraints.

2. **`gradeorbit-calculation-qa`**
   - Required boundary tests.
   - SGPA/CGPA invariants.
   - Missing and absent assessment cases.
   - Grade conversion boundary tests.
   - Target-achievability tests.
   - Regression checklist.

The skills should instruct the agent to read the academic documentation and tests before changing the calculation engine. Keep these instructions concise and point to the canonical project docs rather than duplicating the entire academic scheme.

## 11.4 Skill installation safety

- Inspect the installed skills first.
- Check the skill repository and skill name actually exist.
- Use the official repository and current installation instructions.
- Do not install a similarly named, unrelated skill.
- Do not install every skill from a large repository.
- Do not install a skill that requires an unrelated paid service.
- Record installed skills and their purpose in `docs/agent-tooling.md`.
- If skill installation is blocked, continue using the available skills and report what was unavailable.

---

# 12. Suggested repository architecture

Inspect the existing repo and adapt rather than replacing it. A reasonable starting layout is:

```text
.
├── public/
├── src/
│   ├── app/
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   └── shared/
│   ├── features/
│   │   ├── overview/
│   │   ├── marks-predictor/
│   │   ├── sgpa/
│   │   ├── cgpa/
│   │   ├── target-planner/
│   │   └── settings/
│   ├── domain/
│   │   ├── academic-schemes/
│   │   ├── assessments/
│   │   ├── grades/
│   │   ├── gpa/
│   │   └── scenarios/
│   ├── engine/
│   ├── data/
│   │   ├── schemes/
│   │   ├── assessment-profiles/
│   │   └── grade-profiles/
│   ├── services/
│   │   ├── persistence/
│   │   └── export-import/
│   ├── hooks/
│   ├── lib/
│   ├── styles/
│   └── tests/
├── e2e/
├── docs/
├── .agents/
│   └── skills/              # only if supported by current Antigravity
├── README.md
└── package.json
```

Keep the following boundaries:

- Domain types do not depend on React.
- The calculation engine does not depend on UI components or browser APIs.
- Academic configuration is data, not duplicated hard-coded constants.
- Persistence is accessed through a service boundary.
- UI components render results and collect input; they do not implement GPA mathematics.

---

# 13. Required implementation phases

Complete the following phases in order. Do not stop after producing a plan.

## Phase 0 — Workspace and source audit

- Inspect current repository and Git state.
- Inspect all supplied academic files.
- Audit the HTML prototype.
- Read the installed skills inventory.
- Identify existing frameworks, package manager, and build scripts.
- Record any uncertainties.

**Deliverable:** `docs/source-audit.md` and a concise build plan.

## Phase 1 — Academic domain model

- Define typed course, semester, scheme, assessment, grade, scenario, and result models.
- Encode Semester 1 and Semester 2 course data.
- Encode Profile A and Profile B separately.
- Add provisional/verified status metadata.
- Create an evidence register and questions list.

**Deliverable:** validated academic data configuration and domain types.

## Phase 2 — Calculation engine first

Implement pure functions for:

- Attendance conversion.
- Weighted assessment contribution.
- Assessment status aggregation.
- Best-three contest selection.
- CIE/SEE category totals and configurable eligibility checks.
- Grade conversion.
- SGPA.
- CGPA.
- Target marks.
- Scenario comparison.

Write tests before connecting the engine to the UI.

**Deliverable:** independently tested academic calculation library.

## Phase 3 — Design system and application shell

- Create responsive layout and navigation.
- Build colour, typography, spacing, and status tokens.
- Add reusable form controls, cards, tables, dialogs, alerts, and empty states.
- Establish accessibility patterns.

**Deliverable:** responsive application foundation.

## Phase 4 — Marks Predictor

- Build subject selection.
- Build assessment input forms.
- Add actual/expected/status states.
- Add live weighted score and score breakdown.
- Add contest best-three interface.
- Add explanatory calculation details and uncertainty notices.

**Deliverable:** complete subject marks predictor.

## Phase 5 — SGPA Calculator

- Load course credits from the selected scheme.
- Add grade-point entry or configured grade conversion.
- Show included/excluded courses and credit totals.
- Show confirmed and projected SGPA separately.

**Deliverable:** working SGPA calculator.

## Phase 6 — CGPA Calculator

- Add prior semester data entry.
- Add semester and course credit weighting.
- Add previous-results persistence/import.
- Add cumulative result and progression summary.

**Deliverable:** working CGPA calculator.

## Phase 7 — Target Planner and scenarios

- Add target subject score.
- Add target SGPA and CGPA.
- Calculate required remaining marks.
- Add conservative, expected, and optimistic scenarios.
- Explain achievable and impossible targets.

**Deliverable:** working target planner.

## Phase 8 — Persistence, import/export, and privacy

- Save scenarios locally.
- Validate stored data.
- Add schema versioning and migration behaviour.
- Add JSON export/import.
- Add CSV export where practical.
- Add local reset with confirmation.

**Deliverable:** stable local data management.

## Phase 9 — QA, accessibility, and performance

- Run all unit and component tests.
- Run Playwright end-to-end tests.
- Run axe accessibility checks.
- Test mobile and desktop layouts.
- Test malformed data and storage failures.
- Test production build and browser console.
- Review performance and remove unnecessary dependencies.

**Deliverable:** passing test suite and QA report.

## Phase 10 — Documentation and release preparation

- Write project README.
- Document scheme configuration and grade profile editing.
- Document unknown academic rules.
- Add deployment instructions and configuration.
- Prepare a release checklist.
- Do not deploy publicly without explicit authorization.

**Deliverable:** release-ready local project and handoff report.

---

# 14. Testing and acceptance criteria

Testing must validate the academic rules, not merely whether the page renders.

## 14.1 Attendance boundary tests

Test at least:

| Input | Expected attendance marks |
|---:|---:|
| 0% | 0 |
| 74.99% | 0 |
| 75% | 1 |
| 79.99% | 1 |
| 80% | 2 |
| 84.99% | 2 |
| 85% | 3 |
| 89.99% | 3 |
| 90% | 5 |
| 100% | 5 |

Also test invalid percentages below 0 and above 100.

## 14.2 Weighted assessment tests

- Zero marks.
- Full marks.
- Decimal marks.
- Different maximum marks.
- Empty input.
- Upcoming assessment.
- Expected assessment.
- Completed assessment.
- Absent assessment.
- Exempt and not-applicable components.
- Invalid negative and over-maximum values.
- Partial completion versus final projection.

## 14.3 Contest tests

- Four completed contests with different marks.
- Best-three selection.
- Four equal scores.
- Tied lowest scores.
- One, two, and three completed contests.
- Expected future contest marks.
- Upcoming contest not treated as zero.
- Explicit absent result according to configured policy.
- Different contest maximum marks.

## 14.4 SGPA and CGPA tests

- Multiple subjects with unequal credits.
- PP/non-credit exclusion.
- Missing grade point.
- Incomplete semester.
- Different credits across semesters.
- Multiple semesters.
- Manual grade-point entry.
- Verified and provisional grade profiles.
- Failed course and backlog policy configuration.
- Empty course set / division by zero.
- Precision and display rounding.

Test mathematical invariants where applicable:

- Adding a non-credit PP course must not change SGPA or CGPA.
- Adding a course with the same grade point as the current GPA should preserve the GPA, subject to precision.
- A higher grade point in a positive-credit course should not reduce SGPA/CGPA.
- Reordering courses must not change results.
- A completed semester's course-level cumulative calculation must agree with the weighted combination of its semester results when the same courses and policies are included.

## 14.5 Target calculator tests

- Target already achieved.
- Target exactly achievable.
- Target below current confirmed score.
- Target above maximum possible score.
- One remaining component.
- Multiple remaining components.
- Missing current marks.
- Different assessment maximum marks.
- Target SGPA with different subject credits.
- Target CGPA across unequal semester credits.

## 14.6 End-to-end tests

At minimum test these journeys:

1. New student opens the app and sees a clean, empty state.
2. Student selects a programme and Semester 1.
3. Student enters attendance and assessment marks for a subject.
4. Student sees the correct attendance conversion and weighted breakdown.
5. Student enters four contest scores and sees the best-three calculation.
6. Student sees a visible estimate warning where the grade scale is provisional.
7. Student calculates SGPA using manual grade points.
8. Student adds a previous semester and calculates CGPA.
9. Student changes an upcoming assessment score and sees the projected result update.
10. Student saves, reloads, and restores a scenario.
11. Student exports and reimports their data.
12. Student uses the core flow on a narrow mobile viewport.
13. Student resets local data only after a confirmation step.

## 14.7 Build quality gates

Before declaring the app complete, run the available equivalents of:

- TypeScript type check.
- Lint.
- Unit tests.
- Component tests.
- Playwright tests.
- Accessibility scan.
- Production build.

Do not report a test as passing unless it was actually run and passed. List any tests that could not run and why.

---

# 15. Privacy, security, and reliability

- No authentication in the MVP.
- No student ID or personal contact information required.
- No grade data sent to a third-party AI API.
- No analytics that record individual marks by default.
- Do not include student-entered marks in URLs.
- Validate imported data before loading it.
- Defend against malformed JSON and oversized imports.
- Do not render imported strings as raw HTML.
- Avoid logging personal academic data to the console.
- Use secure dependency practices and avoid unnecessary packages.
- Clearly explain where data is stored and how to erase/export it.

---

# 16. Deployment and release plan

The MVP is a static frontend application and can be hosted on a static web platform.

Evaluate Netlify and Vercel based on the existing project setup. Do not create unnecessary backend infrastructure.

Prepare:

- Production build command.
- Publish directory.
- SPA fallback configuration if needed.
- Environment variable documentation only if environment variables are actually used.
- Preview deployment instructions.
- Domain and public-launch checklist.

Do not add API keys or secrets to frontend source code.

Do not deploy or publish to a public URL until the owner explicitly approves the deployment.

---

# 17. Required documentation deliverables

Create and maintain these documents:

1. `README.md` — project overview, setup, scripts, stack, and feature guide.
2. `docs/product-requirements.md` — personas, problems, feature scope, and user stories.
3. `docs/academic-rules.md` — verified academic rules and the two separate assessment profiles.
4. `docs/academic-evidence-register.md` — source, confidence, and verification status.
5. `docs/academic-questions.md` — unresolved institutional policies that need confirmation.
6. `docs/calculation-engine.md` — formulas, status handling, grade conversion, rounding, and edge cases.
7. `docs/data-model.md` — typed data model and versioning strategy.
8. `docs/technical-architecture.md` — stack, modules, state, persistence, and hosting.
9. `docs/ux-and-interface.md` — navigation, journeys, responsive behaviour, and design system.
10. `docs/qa-and-testing.md` — test strategy, coverage, acceptance criteria, and actual test results.
11. `docs/agent-tooling.md` — installed skills, added skills, tools, and their purpose.
12. `docs/release-checklist.md` — deployment and launch readiness.

Keep documentation aligned with the actual implementation. Do not leave aspirational features documented as completed.

---

# 18. Academic questions that must remain explicit

Create `docs/academic-questions.md` and surface these questions in the settings/help area where appropriate:

1. What is the institution's official letter-grade-to-grade-point conversion table for this 2026 scheme?
2. What are the official grade boundaries, and is grading relative to the cohort, fixed-threshold, or a combination?
3. How exactly does the six-component assessment presentation map to individual courses?
4. Which courses use the integrated, non-integrated, and laboratory CIE/SEE patterns?
5. What are the exact SEE eligibility categories for each assessment type, given the ambiguity in the supplied note?
6. What is the official failed-course/backlog treatment in SGPA and CGPA?
7. How are repeated courses handled in cumulative CGPA?
8. What rounding and decimal precision rules are used for course marks, grade points, SGPA, and CGPA?
9. How are absent, exempt, and not-applicable assessment entries treated?
10. Is the best-three-of-four contest rule valid for every course using Profile A?

Do not block the build on these questions. Implement the configuration controls and mark the unresolved policy as provisional. Never fill the gap with a made-up official rule.

---

# 19. Final review before handoff

Before declaring completion, conduct a critical self-review as four separate reviewers:

### Reviewer A — Academic correctness

Check every formula, source-derived rule, attendance boundary, contest rule, credit count, PP exclusion, grade conversion, and unresolved assumption.

### Reviewer B — Student experience

Check whether a first-time student can calculate a subject result without instructions, whether estimates are understandable, and whether the mobile flow is efficient.

### Reviewer C — Software architecture

Check type safety, separation of domain and UI, configuration versioning, dependency count, persistence reliability, and ease of future scheme updates.

### Reviewer D — QA and accessibility

Check edge cases, test completeness, keyboard use, screen-reader labels, contrast, mobile layouts, and browser errors.

Resolve all critical and high-priority defects before handoff. Document any lower-priority known limitations.

---

# 20. Final handoff report

At the end, provide a concise but complete summary containing:

- What was built.
- The product routes/pages and key features.
- The academic data and profiles configured.
- Which academic rules are verified versus provisional.
- Added skills and tools.
- Architecture and important design decisions.
- Commands used to run, test, and build the app.
- Tests actually run and their results.
- Any known defects or remaining academic questions.
- How to change/add a semester, assessment profile, or grade scale.
- How to deploy after owner approval.

Include screenshots of the key pages if the Antigravity environment supports them.

**Do not claim GradeOrbit is academically official or fully verified while grade boundaries, course-to-profile mapping, or other institutional policies remain unresolved.**

---

# 21. Kickoff instruction for Antigravity

The owner will provide this Markdown document as an attachment or place it at the root of the project as `GradeOrbit_Master_Build_Prompt.md`.

Treat this file as the canonical product and engineering specification. Read it completely before making changes. Then inspect the workspace and all source attachments, check the existing skills, install only the missing recommended skills, and execute the phases in this document through a working local application and a tested handoff.

Do not stop after writing a plan. Do not ask for confirmation on routine implementation details. Use safe defaults and document assumptions. Do stop before destructive actions, public deployment, paid services, or any action that could overwrite or expose the owner's data.

If an academic rule is unknown, implement it as configurable and visibly provisional. Never invent an official grade scale or institutional policy.

**The required outcome is a reliable, polished, tested GradeOrbit application—not merely a design concept or a code scaffold.**
