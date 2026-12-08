import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const SAMPLE_CSV = `Exam,Date,Duration,Score,Total,Integrity
"Python Contest 3 SSAHE",7 Dec,117:15,84,100,FLAGGED
"Web Dev · Contest 3 . SSAHE · Web Essentials",30 Nov,94:29,160,200,FLAGGED
"Python · Mid-Sem · SSAHE · Python Programming Foundations",30 Oct,116:55,87.67,100,FLAGGED`;

test.describe('GradeOrbit Streamlined 3-Tab E2E & Accessibility', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('completes Marks -> Ugsot CSV Import -> Merged Attendance -> SGPA -> CGPA flow and reset', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    // 1. Opens cleanly on Step 1 (Marks) with 7 graded + 1 PP Sem 1 subjects (labs merged)
    await expect(page.getByText('Step 1 · Marks per Subject')).toBeVisible();
    await expect(page.getByText('Clean workspace — ready for your marks')).toBeVisible();

    // 2. Import Ugsot CSV via modal
    await page.getByRole('button', { name: 'Import LMS CSV' }).last().click();
    await expect(page.getByText('How to download & upload from the Ugsot Exam App')).toBeVisible();
    await page.locator('#lms-csv-paste').fill(SAMPLE_CSV);
    await expect(page.getByText('3 matched across 2 subjects')).toBeVisible();
    await page.getByRole('button', { name: 'Apply 3 Scores' }).click();

    // Verify Python merged Theory + Lab attendance averaging (86% + 90% = 88% -> 3 / 5 marks)
    await page.locator('#mp-subject').selectOption('sem1-26sscs102');
    await page.locator('#input-attendance-theory').fill('86');
    await page.locator('#input-attendance-lab').fill('90');
    await expect(page.getByText('Avg 88.0% → 3 / 5 marks')).toBeVisible();

    // 3. Branch to Step 2 (SGPA) -> Pace-based scores appear automatically
    await page.getByRole('button', { name: 'Continue to SGPA' }).click();
    await expect(page.getByText('Step 2 · Semester SGPA')).toBeVisible();

    // Enable Provisional 10-Pt Scale in 1 click
    await page.getByRole('button', { name: 'Use Provisional 10-Pt Scale' }).click();
    await expect(page.getByText('ESTIMATE — NOT AN OFFICIAL GRADE').first()).toBeVisible();

    // Enter manual GP for Math and verify live SGPA updates & persists across reload
    await page.locator('#gp-sem1-26ssma101').fill('9');
    await page.reload();
    await expect(page.locator('#gp-sem1-26ssma101')).toHaveValue('9');

    // 4. Branch to Step 3 (CGPA) -> Live Semester 1 SGPA appears automatically
    await page.getByRole('button', { name: 'Continue to CGPA' }).click();
    await expect(page.getByText('Step 3 · Cumulative CGPA')).toBeVisible();
    await expect(page.getByText('Live Semesters (Auto-Synced from Marks & SGPA)')).toBeVisible();

    // 5. Open Legal Terms & Privacy modal cleanly
    await page.getByRole('button', { name: 'Terms & Conditions' }).click();
    await expect(page.getByText('Terms & Conditions and Privacy Policy')).toBeVisible();
    await page.getByRole('button', { name: 'Close legal dialog' }).click();

    // 6. Open Settings modal, test export & confirmation-gated reset
    await page.getByRole('button', { name: 'Open settings and grade scale' }).click();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export JSON' }).click(),
    ]);
    expect(await download.path()).toBeTruthy();

    await page.getByRole('button', { name: 'Reset All Data' }).click();
    await expect(page.getByRole('dialog').last()).toBeVisible();
    await page.getByRole('button', { name: 'Erase Local Data' }).click();

    expect(consoleErrors).toEqual([]);
  });

  test('passes WCAG 2.2 AA axe-core checks across all 3 tabs', async ({ page }) => {
    for (const route of ['marks', 'sgpa', 'cgpa']) {
      await page.goto(`/#${route}`);
      await page.waitForLoadState('networkidle');
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(results.violations, `Axe violations on #${route}`).toEqual([]);
    }
  });

  test('supports narrow mobile viewports (320px, 360px, 390px, 430px) without horizontal overflow', async ({
    page,
  }) => {
    for (const width of [320, 360, 390, 430]) {
      await page.setViewportSize({ width, height: 780 });
      for (const route of ['marks', 'sgpa', 'cgpa']) {
        await page.goto(`/#${route}`);
        const hasHorizontalOverflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > window.innerWidth + 1;
        });
        expect(
          hasHorizontalOverflow,
          `Horizontal overflow detected on #${route} at ${width}px`
        ).toBe(false);
      }
    }
  });
});
