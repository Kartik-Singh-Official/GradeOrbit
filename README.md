# GradeOrbit

**Know where you stand. Plan where you’re going.**

GradeOrbit is an open-source, student-first academic performance planner streamlined into a simple **3-step branched flow**:

1. **Subject Marks** — Enter marks or import your college LMS `.csv` export in 2 clicks.
2. **SGPA** — Automatically pulls your saved Subject Marks, converts them (with your chosen scale or manual grade points), and excludes `PP` non-credit courses.
3. **CGPA** — Automatically pulls your live Semester 1 & 2 SGPAs and combines them with any extra semesters.

> **Disclaimer:** GradeOrbit is an independent student utility, not an official application of Sri Siddhartha Academy of Higher Education (SSAHE) or Sri Siddhartha Institute of Technology (SSIT). All unverified grade scales and course-to-profile mappings are visibly marked provisional.

---

## Ugsot Exam App CSV Import (4 Steps)

1. Open the **Ugsot Exam App** on your Mac.
2. Go to **History**.
3. Download the **CSV** file from the **top-right corner**.
4. Open GradeOrbit, click **Import LMS CSV**, and upload that file.

GradeOrbit automatically maps exams like `Python Contest 3 SSAHE`, `Web Dev · Contest 3 . SSAHE · Web Essentials` (including non-100 totals like `160 / 200`), `Mathematics · Mid-Sem`, `Technical Communication · Mid-Sem`, `Computer Fundamentals`, `Industrial Economics`, and `Indian Knowledge System` directly into each subject.

---

## Cross-Device Sync with Supabase (Optional & Open-Source Ready)

GradeOrbit works 100% locally out of the box via `localStorage`. To enable **Email + Password** cross-device sync for yourself and your college friends:

1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in Supabase and run [`supabase/schema.sql`](supabase/schema.sql) (this creates `public.user_workspaces` with strict Row Level Security so each student can only access their own data).
3. Copy `.env.example` to `.env.local` and fill in your public keys:
   ```bash
   cp .env.example .env.local
   ```
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-public-anon-key
   ```
4. Restart the dev server (`npm run dev`).

*(Never put `service_role` keys in frontend env files.)*

---

## Local Development

```bash
npm install
npm run dev        # Start local Vite dev server
npm run build      # Typecheck + production build into dist/
npm run preview    # Preview production build locally
npm run typecheck  # Strict TypeScript check
npm run lint       # ESLint check
npm test           # Run Vitest unit & component tests
npm run test:e2e   # Run Playwright E2E + axe-core WCAG 2.2 AA tests
npm run qa         # Run typecheck, lint, unit/component tests, and build
```
