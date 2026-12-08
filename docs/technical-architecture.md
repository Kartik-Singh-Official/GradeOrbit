# Technical Architecture

## 1. Stack
- **UI Framework:** React 19 + TypeScript (strict mode)
- **Bundler:** Vite 6
- **Styling:** Tailwind CSS v4 + CSS custom property design tokens (`src/styles/tokens.css`)
- **Icons:** Lucide React
- **Validation:** Zod (`src/services/persistence/schema.ts`)
- **Testing:** Vitest, Testing Library, Playwright, `@axe-core/playwright`

## 2. Module Boundaries

```text
src/
├── domain/        # Pure TypeScript academic & scenario types (zero React imports)
├── data/          # Versioned academic schemes, assessment profiles, and grade profiles
├── engine/        # Pure deterministic calculation & formatting modules
├── services/      # Typed localStorage persistence, Zod validation, JSON/CSV import/export, demo seed
├── app/           # WorkspaceContext provider & hash-based route controller
├── components/    # Shared UI primitives & responsive AppShell
└── features/      # Overview, Marks Predictor, SGPA, CGPA, Target Planner, Settings
```

## 3. Architectural Guardrails
1. **UI components never implement academic math:** All formulas reside in `src/engine/`.
2. **Configuration is data:** Courses, credits, profiles, and grade scales reside in `src/data/`.
3. **Privacy-first persistence:** Student marks are stored strictly in browser `localStorage` (`gradeorbit.workspace.v1`) and never encoded into URLs or sent to external APIs.
4. **Static SPA hosting:** Output in `dist/` runs completely offline after initial load.
