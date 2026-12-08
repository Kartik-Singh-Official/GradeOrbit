import { Shield, X } from 'lucide-react';
import { useEffect, useRef } from 'react';

export type LegalTab = 'terms' | 'privacy';

interface LegalModalProps {
  open: boolean;
  activeTab: LegalTab;
  onTabChange: (tab: LegalTab) => void;
  onClose: () => void;
}

export function LegalModal({ open, activeTab, onTabChange, onClose }: LegalModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden overscroll-contain rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--border-default)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-[var(--accent-primary)]" aria-hidden="true" />
            <h2 id="legal-modal-title" className="text-base font-semibold text-[var(--ink-primary)]">
              Terms & Conditions and Privacy Policy
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            aria-label="Close legal dialog"
            onClick={onClose}
            className="rounded-md p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="border-b border-[var(--border-default)] bg-[var(--bg-canvas)] px-5 py-2">
          <div className="inline-flex rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-1">
            <button
              type="button"
              onClick={() => onTabChange('terms')}
              className={`rounded px-3 py-1 text-xs font-semibold ${
                activeTab === 'terms'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                  : 'text-[var(--ink-secondary)]'
              }`}
            >
              Terms & Conditions
            </button>
            <button
              type="button"
              onClick={() => onTabChange('privacy')}
              className={`rounded px-3 py-1 text-xs font-semibold ${
                activeTab === 'privacy'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                  : 'text-[var(--ink-secondary)]'
              }`}
            >
              Privacy Policy
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5 text-xs leading-relaxed text-[var(--ink-secondary)]">
          {activeTab === 'terms' ? (
            <>
              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                1. Independent Student Utility (No Official Affiliation)
              </h3>
              <p>
                GradeOrbit is an independent, open-source student project released under the{' '}
                <strong>MIT License</strong>. It is not affiliated with, endorsed by, or an
                official application of Sri Siddhartha Academy of Higher Education (SSAHE), Sri
                Siddhartha Institute of Technology (SSIT), or the Ugsot Exam App.
              </p>

              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                2. Provisional Estimates & Academic Responsibility
              </h3>
              <p>
                Calculated scores, pace projections, letter grades, SGPA, and CGPA are informational
                estimates only. Official letter-grade cutoffs, relative-grading curves, component
                weightages for non-contest courses, and rounding rules are set exclusively by the
                institution and may differ from provisional defaults configured in GradeOrbit. Always
                verify final results against official university transcripts.
              </p>

              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                3. Acceptable Use & Ugsot CSV Imports
              </h3>
              <p>
                GradeOrbit only parses CSV files that you manually export and choose to upload or
                paste. Do not use GradeOrbit with credentials or exports belonging to another student
                without their consent.
              </p>

              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                4. No Warranty
              </h3>
              <p>
                As provided under the MIT License, GradeOrbit is offered “as is”, without warranty of
                any kind, express or implied.
              </p>
            </>
          ) : (
            <>
              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                1. Local-First by Default
              </h3>
              <p>
                By default, all marks, CSV imports, SGPA overrides, and CGPA records remain strictly
                on your device inside browser <code>localStorage</code>. GradeOrbit does not require
                your name, USN/student ID, phone number, or college login password.
              </p>

              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                2. Ugsot Exam App CSV Processing
              </h3>
              <p>
                When you upload a CSV downloaded from the Ugsot Exam App, parsing happens 100%
                locally inside your browser. The original CSV file is never uploaded to external
                servers, and third-party AI APIs are never used to read or compute your grades.
              </p>

              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                3. Optional Cross-Device Cloud Sync (Supabase)
              </h3>
              <p>
                If you optionally create an account and sign in with Email + Password, your
                workspace JSON is stored in a Supabase PostgreSQL database protected by{' '}
                <strong>Row Level Security (RLS)</strong> so only your authenticated account (
                <code>auth.uid() = user_id</code>) can read, update, or delete your data. Your
                marks are never sold, shared with advertisers, or exposed to other students.
              </p>

              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                4. Your Data Rights (Export & Erasure)
              </h3>
              <p>
                You can export your complete workspace as JSON (or SGPA as CSV) at any time from
                Settings, and you can permanently erase all local data using{' '}
                <strong>Reset All Data</strong>.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
