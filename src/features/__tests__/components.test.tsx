import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../app/App';
import { WORKSPACE_STORAGE_KEY } from '../../services/persistence/storage';

describe('GradeOrbit streamlined 3-tab branched UI', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.location.hash = '';
  });

  afterEach(() => {
    cleanup();
  });

  it('opens cleanly on Step 1 (Subject Marks) without fabricated sample marks', () => {
    render(<App />);
    expect(screen.getByText(/step 1 · marks per subject/i)).toBeInTheDocument();
    expect(screen.getByText(/clean workspace — ready for your marks/i)).toBeInTheDocument();
  });

  it('averages Theory + Lab attendance on merged Python, computes best-3 contests, and projects pace into SGPA & CGPA', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByLabelText(/^subject$/i), 'sem1-26sscs102');

    const theoryAtt = screen.getByLabelText(/theory attendance \(%\)/i);
    const labAtt = screen.getByLabelText(/lab attendance \(%\)/i);
    await user.type(theoryAtt, '86');
    await user.type(labAtt, '90');
    // Avg (86 + 90)/2 = 88% -> 3 / 5 marks
    expect(screen.getByText(/avg 88\.0% → 3 \/ 5 marks/i)).toBeInTheDocument();

    for (const [idx, val] of [
      [1, '80'],
      [2, '60'],
      [3, '90'],
      [4, '70'],
    ] as const) {
      const cStatus = document.getElementById(`contest-${idx}-status`) as HTMLSelectElement;
      await user.selectOptions(cStatus, 'completed');
      const cInput = document.getElementById(`contest-${idx}-marks`) as HTMLInputElement;
      await user.clear(cInput);
      await user.type(cInput, val);
    }
    expect(screen.getByText(/12\.00 \/ 15/)).toBeInTheDocument();

    // Branch to Step 2 (SGPA) -> 15 / 20 completed weight = 75.00 pace!
    await user.click(screen.getByRole('button', { name: /continue to sgpa/i }));
    expect(screen.getByText(/step 2 · semester sgpa/i)).toBeInTheDocument();
    expect(screen.getByText('75.00')).toBeInTheDocument();

    // Enable Provisional 10-Pt Scale -> 75% auto-converts to A (8 GP), NOT F!
    await user.click(screen.getByRole('button', { name: /use provisional 10-pt scale/i }));
    expect(screen.getByText(/estimate — not an official grade/i)).toBeInTheDocument();

    // Math (4 cr) manual GP = 9, Python (merged 4 cr) pace GP = 8 => (36+32)/8 = 8.50
    const dmGp = screen.getByLabelText(/grade point for discrete mathematical foundations/i);
    await user.clear(dmGp);
    await user.type(dmGp, '9');
    expect(screen.getByText('8.50')).toBeInTheDocument();

    // Branch to Step 3 (CGPA) -> live Semester 1 SGPA should appear automatically
    await user.click(screen.getByRole('button', { name: /continue to cgpa/i }));
    expect(screen.getByText(/step 3 · cumulative cgpa/i)).toBeInTheDocument();
    expect(screen.getAllByText('8.50').length).toBeGreaterThanOrEqual(2);
  });

  it('imports Ugsot Exam App CSV via modal with 4-step guide and shows Terms & Privacy modals', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getAllByRole('button', { name: /import lms csv/i })[1]!);
    expect(screen.getByText(/how to download & upload from the ugsot exam app/i)).toBeInTheDocument();

    const textarea = screen.getByLabelText(/or paste exported csv text/i);
    await user.type(
      textarea,
      'Exam,Date,Duration,Score,Total,Integrity\n"Python Contest 3 SSAHE",7 Dec,117:15,84,100,FLAGGED'
    );

    expect(screen.getByText(/1 matched across 1 subject/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /apply 1 scores/i }));

    await user.selectOptions(screen.getByLabelText(/^subject$/i), 'sem1-26sscs102');
    const c3 = document.getElementById('contest-3-marks') as HTMLInputElement;
    expect(c3.value).toBe('84');

    // Open Terms & Privacy modal
    await user.click(screen.getByRole('button', { name: /terms & conditions/i }));
    expect(screen.getAllByText(/mit license/i).length).toBeGreaterThanOrEqual(1);
    const legalDialog = screen.getByRole('dialog');
    await user.click(within(legalDialog).getByRole('button', { name: /^privacy policy$/i }));
    expect(screen.getByText(/local-first by default/i)).toBeInTheDocument();
  });

  it('requires confirmation before resetting all local data inside Settings modal', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /load sample demo/i }));
    expect(screen.getByText(/^demo$/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /open settings and grade scale/i }));
    await user.click(screen.getByRole('button', { name: /reset all data/i }));
    await user.click(screen.getByRole('button', { name: /erase local data/i }));
    expect(window.localStorage.getItem(WORKSPACE_STORAGE_KEY)).not.toContain('"isDemoMode":true');
  });
});
