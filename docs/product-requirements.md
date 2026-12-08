# Product Requirements — GradeOrbit

## 1. Product Positioning
- **Name:** GradeOrbit
- **Tagline:** Know where you stand. Plan where you’re going.
- **Value Proposition:** Your academic performance, projected clearly.

## 2. Personas & Jobs to Be Done
1. **Undergraduate Student (Primary):** Wants to track internal marks as the semester progresses, understand how discrete attendance and best-3-of-4 contests affect final marks, estimate SGPA/CGPA without treating upcoming exams as zero, and compute exact marks needed in upcoming exams.
2. **Class Representative / Coordinator (Secondary):** Needs to inspect scheme credits, verify course-to-profile mappings, and configure verified grade boundaries once released.

## 3. Core Functional Scope (MVP)
- **Overview Dashboard:** Active programme/semester context, SGPA/CGPA summary, assessment completion counts, empty state with optional Demo Mode.
- **Marks Predictor:** Dual confirmed/projected score tracking across Profile A and Profile B, discrete attendance band lookup, best-3-of-4 contest evaluation, configurable component maximums, scenario snapshots, and "How is this calculated?" breakdown.
- **SGPA Calculator:** Scheme-backed credit table, manual grade-point mode, PP non-credit exclusion, confirmed vs. projected SGPA, CSV export.
- **CGPA Calculator:** Multi-semester course-level cumulative weighting, repeat/backlog policy configuration, JSON import.
- **Target Planner:** Subject, SGPA, and CGPA target feasibility + Conservative/Expected/Optimistic scenario comparison.
- **Settings & Data Management:** Grade scale editor, course profile overrides, institutional policy toggles, JSON backup/restore, confirmed reset, and transparent list of unresolved academic questions.

## 4. Non-Goals in MVP
- No user accounts, cloud sync, backend database, or AI-based grade prediction.
- No admin portal or claims of official SSAHE endorsement.
