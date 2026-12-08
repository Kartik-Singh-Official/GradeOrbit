# Agent Tooling & Skills Inventory

This document records the Antigravity skills and development/testing tools evaluated, installed, and used during the GradeOrbit build.

## 1. Pre-Installed Built-in & Global Skills Reviewed

From the live Antigravity installation, the following relevant built-in skills were already available and did **not** need re-installation:
- `antigravity-guide` — Antigravity platform, CLI, IDE, and customization sitemap.
- `agy-customizations` — Customization discovery, precedence, and project-local skill setup.
- `accidental-data-loss-prevention` — Safeguards against irreversible data or workspace loss.
- `generative_ui` — Interactive visual design principles (for reference only; app built as standalone React/Vite SPA).
- `pinokio` — Global skill at `~/.agents/skills/pinokio` (unrelated to this frontend build, left untouched).

## 2. Newly Installed Recommended Skills (Project-Local)

Installed into `.agents/skills/` via `npx skills add` for `antigravity`:

| Skill | Source Repo | Purpose in GradeOrbit |
|---|---|---|
| `frontend-design` | `anthropics/skills` | Intentional typography, distinctive academic precision visual direction, avoiding generic AI UI clichés. |
| `vercel-react-best-practices` | `vercel-labs/agent-skills` | React rendering efficiency, bundle hygiene, derived state without redundant effects, and localStorage schema versioning. |
| `web-design-guidelines` | `vercel-labs/agent-skills` | Auditing accessibility, focus management, form labels, `tabular-nums`, reduced motion, and responsive touch targets. |
| `vercel-composition-patterns` | `vercel-labs/agent-skills` | Clean compound/variant React component APIs without boolean-prop proliferation. |
| `writing-guidelines` | `vercel-labs/agent-skills` | Clear, concise, active-voice microcopy, error messages, and technical documentation. |

*(Note: In `vercel-labs/agent-skills`, `react-best-practices` and `composition-patterns` are published under the names `vercel-react-best-practices` and `vercel-composition-patterns`.)*

## 3. Project-Local Domain & QA Skills Created

Created under `.agents/skills/` (supported workspace customization path per `agy-customizations`):

1. `gradeorbit-academic-domain` (`.agents/skills/gradeorbit-academic-domain/SKILL.md`)
   - Enforces evidence hierarchy, separate Profile A vs. Profile B assessment models, exact attendance table, best-3-of-4 contest non-zero missing rules, PP credit exclusion, and the no-fabrication grade policy.
2. `gradeorbit-calculation-qa` (`.agents/skills/gradeorbit-calculation-qa/SKILL.md`)
   - Enforces boundary testing (attendance bands, grade thresholds), GPA invariants, missing/absent assessment states, target achievability constraints, and regression checks before any engine edit.

## 4. Engineering & Testing Stack

- **Runtime / Build:** React 19, TypeScript (strict), Vite, Tailwind CSS v4, Lucide React, Zod, React Hook Form.
- **Unit & Component Testing:** Vitest, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `jsdom`.
- **Browser E2E & Accessibility:** `@playwright/test`, `@axe-core/playwright`.
- **Linting:** ESLint (`typescript-eslint`, `react-hooks`, `react-refresh`).
