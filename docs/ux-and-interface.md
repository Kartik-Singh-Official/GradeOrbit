# UX & Interface Specification

## 1. Visual Direction
GradeOrbit uses a calm, high-contrast daylight academic ledger palette (`#F7F9FC` canvas, `#FFFFFF` surfaces, `#0F172A` primary ink, `#1E40AF` cobalt accent) paired with semantic status colors (`#065F46` emerald for confirmed marks, `#92400E` amber for provisional estimates, `#991B1B` crimson for errors/impossible targets). Status is always paired with explicit text badges and icons so color is never the sole carrier of meaning.

## 2. Navigation & Responsive Behaviour
- **Desktop (`>= 1024px`):** Sticky 56px utility header + 224px left navigation rail (`Overview`, `Marks Predictor`, `SGPA Calculator`, `CGPA Calculator`, `Target Planner`, `Settings & Scheme`).
- **Mobile (`< 1024px`):** Compact header + fixed bottom navigation bar with safe-area padding (`env(safe-area-inset-bottom)`), minimum 44px touch targets, and single-column responsive cards tested down to `320px` width without horizontal scrolling on primary controls.

## 3. Accessibility (WCAG 2.2 AA)
- Skip link (`Skip to main content`) to `#main-content`.
- Visible `:focus-visible` ring on all interactive controls.
- Explicit `<label htmlFor>` bindings on all inputs, sliders, and selects.
- Live regions (`aria-live="polite"` / `role="alert"`) for validation errors and save confirmations.
- `tabular-nums` on all numeric score, credit, and GPA columns.
- `prefers-reduced-motion` media query respected globally.
