# Data Model & Versioning Strategy

## 1. Design Principles

- **Pure domain types:** All core models live under `src/domain/` with zero React or browser dependencies.
- **Configuration as data:** Academic schemes, courses, assessment profiles, and grade scales live under `src/data/` and are referenced by stable IDs (`courseId`, `profileId`, `gradeProfileId`).
- **Independent versioning:** Schemes (`version: "2026.1.0"`), profiles (`version: "1.0.0"`), and workspace persistence (`formatVersion: 1`) are versioned separately.

## 2. Core Entities

- **`AcademicScheme`** (`src/domain/academic-schemes/types.ts`): Institution metadata, programmes, semesters, and courses.
- **`Course`**: Includes `creditType: 'graded' | 'non_credit'`, `credits: number | null`, `defaultAssessmentProfileId`, `profileAssignmentStatus`, `verificationStatus`, and `sourceNote`.
- **`AssessmentProfile`** (`src/domain/assessments/types.ts`): Separates `relative_six_component` (Profile A) from `cie_see_integrated`, `cie_see_non_integrated`, `cie_see_laboratory`, and `cie_only_100` (Profile B).
- **`CourseAssessmentState`**: Stores per-component `AssessmentEntry` (`status`, `marksObtained`, `maximumMarks`), 4 `ContestEntry` records, and `absentPolicy`.
- **`GradeProfile`** (`src/domain/grades/types.ts`): Supports `mode: 'none' | 'verified' | 'provisional'`, configurable `roundingPolicy` and `boundaryPolicy`.
- **`SemesterRecord` & `SemesterCourseGradeRecord`** (`src/domain/gpa/types.ts`): Course-level grade records across semesters for accurate credit-weighted CGPA.
- **`StudentWorkspace`** (`src/domain/scenarios/types.ts`): Minimal local-only workspace (no PII—no name, student ID, email, or phone).

## 3. Migration & Safety Rules

- Stored data is validated at runtime via Zod schemas (`src/services/persistence/schema.ts`).
- Saved scenarios store `schemeId`, `schemeVersion`, `gradeProfileId`, and `gradeProfileVersion`.
- If a saved workspace uses an older `formatVersion` or mismatched `schemeVersion`, a safe migration path upgrades compatible shapes or surfaces a non-destructive backup/export banner rather than silently reinterpreting old marks.
- Malformed or corrupted JSON in `localStorage` is caught gracefully, preserving the raw payload for optional export/recovery while keeping the UI functional.
