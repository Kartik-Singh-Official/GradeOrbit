import {
  Calculator,
  Cloud,
  CloudOff,
  Compass,
  FileSpreadsheet,
  GraduationCap,
  Settings,
  TrendingUp,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useWorkspace, type NavRoute } from '../../app/WorkspaceContext';
import { AccountModal } from '../../features/auth/AccountModal';
import { LegalModal, type LegalTab } from '../../features/legal/LegalModal';
import { LmsImportModal } from '../../features/lms-import/LmsImportModal';
import { SettingsModal } from '../../features/settings/SettingsModal';
import { AlertBanner } from '../ui/AlertBanner';
import { Badge } from '../ui/Badge';

interface NavStep {
  id: NavRoute;
  stepNum: number;
  label: string;
  shortLabel: string;
  icon: typeof Calculator;
}

const NAV_STEPS: NavStep[] = [
  { id: 'marks', stepNum: 1, label: 'Subject Marks', shortLabel: 'Marks', icon: Calculator },
  { id: 'sgpa', stepNum: 2, label: 'SGPA', shortLabel: 'SGPA', icon: GraduationCap },
  { id: 'cgpa', stepNum: 3, label: 'CGPA', shortLabel: 'CGPA', icon: TrendingUp },
];

interface AppShellProps {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  children: ReactNode;
}

export function AppShell({ activeRoute, onNavigate, children }: AppShellProps) {
  const {
    workspace,
    activeProgramme,
    activeSemester,
    activeGradeProfile,
    authUser,
    syncStatus,
    storageWarning,
    dismissStorageWarning,
    resetAllLocalData,
  } = useWorkspace();

  const [lmsModalOpen, setLmsModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<{ open: boolean; tab: LegalTab }>({
    open: false,
    tab: 'terms',
  });

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--ink-primary)] pb-20 sm:pb-6">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[var(--accent-primary)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      {/* Clean Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-default)] bg-[var(--bg-surface)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-white"
              aria-hidden="true"
            >
              <Compass className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span translate="no" className="text-base font-bold tracking-tight text-[var(--ink-primary)]">
                  GradeOrbit
                </span>
                {workspace.isDemoMode ? (
                  <Badge tone="provisional">Demo</Badge>
                ) : null}
              </div>
              <p className="truncate text-xs text-[var(--ink-secondary)]">
                {activeProgramme.code} · {activeSemester.label}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {workspace.isDemoMode ? (
              <button
                type="button"
                onClick={resetAllLocalData}
                className="min-h-9 rounded-[var(--radius-sm)] border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100"
              >
                Exit Demo
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => setLmsModalOpen(true)}
              aria-label="Import LMS CSV"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--accent-primary)]/30 bg-[var(--accent-soft)]/60 px-2.5 py-1.5 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-soft)]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Import LMS</span>
            </button>

            <button
              type="button"
              onClick={() => setAccountModalOpen(true)}
              aria-label={authUser ? `Cloud sync account (${authUser.email})` : 'Sign in for cross-device sync'}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
            >
              {authUser ? (
                <>
                  <Cloud
                    className={`h-3.5 w-3.5 shrink-0 ${
                      syncStatus === 'synced'
                        ? 'text-[var(--status-confirmed-ink)]'
                        : syncStatus === 'error'
                          ? 'text-[var(--status-danger-ink)]'
                          : 'text-[var(--accent-primary)]'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline max-w-28 truncate">
                    {syncStatus === 'syncing' ? 'Syncing…' : authUser.email}
                  </span>
                </>
              ) : (
                <>
                  <CloudOff className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
                  <span className="hidden sm:inline">Sign In</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSettingsModalOpen(true)}
              aria-label="Open settings and grade scale"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
            >
              <Settings className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden md:inline">
                {activeGradeProfile.mode === 'none'
                  ? 'Settings'
                  : activeGradeProfile.mode === 'provisional'
                    ? 'Scale: Prov. 10-Pt'
                    : 'Scale: Verified'}
              </span>
            </button>
          </div>
        </div>

        {/* Desktop & Tablet 3-Step Branched Navigation */}
        <nav
          aria-label="Primary calculators"
          className="hidden border-t border-[var(--border-default)] bg-[var(--bg-canvas)]/70 sm:block"
        >
          <div className="mx-auto grid max-w-5xl grid-cols-3 gap-2 px-4 py-2 sm:px-6">
            {NAV_STEPS.map((step) => {
              const Icon = step.icon;
              const isActive = activeRoute === step.id;
              return (
                <a
                  key={step.id}
                  href={`#${step.id}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(step.id);
                  }}
                  className={`flex min-h-10 items-center justify-center gap-2 rounded-[var(--radius-sm)] border px-3 py-1.5 text-sm font-medium transition-colors duration-150 ${
                    isActive
                      ? 'border-[var(--accent-primary)] bg-[var(--bg-surface)] text-[var(--accent-primary)] font-semibold shadow-[var(--shadow-sm)]'
                      : 'border-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)]/70 hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      isActive
                        ? 'bg-[var(--accent-primary)] text-white'
                        : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    {step.stepNum}
                  </span>
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{step.label}</span>
                </a>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main id="main-content" className="mx-auto max-w-5xl px-4 py-5 sm:px-6">
        {storageWarning ? (
          <div className="mb-4">
            <AlertBanner
              tone="provisional"
              title="Local workspace notice"
              actions={
                <button
                  type="button"
                  onClick={dismissStorageWarning}
                  className="rounded border border-amber-300 bg-white px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-50"
                >
                  Dismiss
                </button>
              }
            >
              {storageWarning}
            </AlertBanner>
          </div>
        ) : null}

        {children}

        <footer className="mt-8 border-t border-[var(--border-default)] pt-4 text-xs text-[var(--ink-muted)] flex flex-wrap items-center justify-between gap-2">
          <span>
            GradeOrbit · Independent MIT open-source student utility (estimates only, not official
            SSAHE results).
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setLegalModal({ open: true, tab: 'terms' })}
              className="underline hover:text-[var(--ink-primary)]"
            >
              Terms & Conditions
            </button>
            <button
              type="button"
              onClick={() => setLegalModal({ open: true, tab: 'privacy' })}
              className="underline hover:text-[var(--ink-primary)]"
            >
              Privacy Policy
            </button>
          </div>
        </footer>
      </main>

      {/* Mobile 3-Tab Bottom Navigation */}
      <nav
        aria-label="Mobile calculators"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-default)] bg-[var(--bg-surface)]/95 backdrop-blur-sm sm:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="grid grid-cols-3">
          {NAV_STEPS.map((step) => {
            const Icon = step.icon;
            const isActive = activeRoute === step.id;
            return (
              <a
                key={step.id}
                href={`#${step.id}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(step.id);
                }}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 px-2 py-1.5 text-xs font-medium ${
                  isActive
                    ? 'text-[var(--accent-primary)] font-semibold'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {step.stepNum}. {step.shortLabel}
                </span>
              </a>
            );
          })}
        </div>
      </nav>

      <LmsImportModal
        open={lmsModalOpen}
        onClose={() => setLmsModalOpen(false)}
        onApplied={() => onNavigate('marks')}
      />
      <AccountModal open={accountModalOpen} onClose={() => setAccountModalOpen(false)} />
      <SettingsModal open={settingsModalOpen} onClose={() => setSettingsModalOpen(false)} />
      <LegalModal
        open={legalModal.open}
        activeTab={legalModal.tab}
        onTabChange={(tab) => setLegalModal({ open: true, tab })}
        onClose={() => setLegalModal((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
