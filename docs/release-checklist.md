# Release & Deployment Checklist

## 1. Static Hosting Configuration
- **Build command:** `npm run build`
- **Publish directory:** `dist`
- **SPA fallback:** Configured in `netlify.toml` (`/* -> /index.html 200`) and `vercel.json` (`/(.*) -> /index.html`).
- **Environment variables:** None required (100% client-side static application; zero API keys or secrets).

## 2. Preview Deployment Commands (Do Not Run Without Owner Approval)
- **Netlify preview:** `npx netlify deploy --dir=dist`
- **Vercel preview:** `npx vercel --prebuilt` (after `npm run build`)

## 3. Pre-Public-Launch Checklist
- [ ] Confirm official SSAHE BE 2026 letter-grade boundaries and grade-point table (`docs/academic-questions.md`).
- [ ] Confirm course-to-profile mappings (Profile A vs. Profile B Integrated / Non-Integrated / Laboratory).
- [ ] Confirm Constitution of India course code (`26HSCI110` vs. `26HSC1110`).
- [ ] Confirm SEE 40% category eligibility rules, rounding stage, and repeat/backlog rules.
- [ ] Check availability of the `GradeOrbit` name, domain, and trademark before public marketing.
- [ ] Run `npm run qa` and `npm run test:e2e` on the release commit.
- [ ] Obtain explicit owner approval before deploying to a public URL or pushing to a public remote.
