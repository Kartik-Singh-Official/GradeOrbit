import { Cloud, CloudOff, LogOut, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useWorkspace } from '../../app/WorkspaceContext';
import { AlertBanner } from '../../components/ui/AlertBanner';
import { Badge } from '../../components/ui/Badge';

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
}

export function AccountModal({ open, onClose }: AccountModalProps) {
  const {
    supabaseConfigured,
    authUser,
    syncStatus,
    syncError,
    lastSyncedAt,
    signIn,
    signUp,
    signOut,
    syncNow,
  } = useWorkspace();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'confirmed' | 'danger'; text: string } | null>(
    null
  );
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    setFeedback(null);
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!email.trim() || password.length < 6) {
      setFeedback({
        tone: 'danger',
        text: 'Enter a valid email address and a password of at least 6 characters.',
      });
      return;
    }

    setSubmitting(true);
    const res =
      mode === 'signin'
        ? await signIn(email.trim(), password)
        : await signUp(email.trim(), password);
    setSubmitting(false);

    if (!res.ok && res.error) {
      setFeedback({ tone: 'danger', text: res.error });
    } else if (res.message) {
      setFeedback({ tone: 'confirmed', text: res.message });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
    >
      <div className="w-full max-w-md overscroll-contain rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--border-default)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            {authUser ? (
              <Cloud className="h-5 w-5 text-[var(--status-confirmed-ink)]" aria-hidden="true" />
            ) : (
              <CloudOff className="h-5 w-5 text-[var(--ink-secondary)]" aria-hidden="true" />
            )}
            <h2 id="account-modal-title" className="text-base font-semibold text-[var(--ink-primary)]">
              Cloud Sync (Supabase)
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            aria-label="Close account dialog"
            onClick={onClose}
            className="rounded-md p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {!supabaseConfigured ? (
            <AlertBanner tone="info" title="Running in local-only mode">
              <p>
                Your marks are already saved automatically in this browser. To enable cross-device
                Supabase sync, add <code>VITE_SUPABASE_URL</code> and{' '}
                <code>VITE_SUPABASE_ANON_KEY</code> to <code>.env.local</code> and run{' '}
                <code>supabase/schema.sql</code>.
              </p>
            </AlertBanner>
          ) : null}

          {authUser ? (
            <div className="space-y-4">
              <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-canvas)] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--ink-secondary)]">Signed in as</span>
                  <Badge
                    tone={
                      syncStatus === 'synced'
                        ? 'confirmed'
                        : syncStatus === 'error'
                          ? 'danger'
                          : 'info'
                    }
                  >
                    {syncStatus === 'synced'
                      ? 'Synced'
                      : syncStatus === 'syncing'
                        ? 'Syncing…'
                        : syncStatus === 'error'
                          ? 'Sync Error'
                          : 'Local'}
                  </Badge>
                </div>
                <p className="text-sm font-semibold text-[var(--ink-primary)] break-all">
                  {authUser.email}
                </p>
                {lastSyncedAt ? (
                  <p className="text-xs text-[var(--ink-muted)]">
                    Last synced:{' '}
                    {new Intl.DateTimeFormat(undefined, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    }).format(new Date(lastSyncedAt))}
                  </p>
                ) : null}
              </div>

              {syncError ? (
                <AlertBanner tone="danger" title="Sync error" role="alert">
                  {syncError}
                </AlertBanner>
              ) : null}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void syncNow()}
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Sync Now
                </button>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-default)] px-4 py-2 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-2 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-canvas)] p-1">
                <button
                  type="button"
                  onClick={() => setMode('signin')}
                  className={`rounded py-1.5 text-xs font-semibold ${
                    mode === 'signin'
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                      : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setMode('signup')}
                  className={`rounded py-1.5 text-xs font-semibold ${
                    mode === 'signup'
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                      : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="auth-email" className="text-xs font-medium text-[var(--ink-secondary)]">
                  Email
                </label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  required
                  placeholder="student@example.com…"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-h-10 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="auth-password" className="text-xs font-medium text-[var(--ink-secondary)]">
                  Password (min. 6 characters)
                </label>
                <input
                  id="auth-password"
                  name="password"
                  type="password"
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  minLength={6}
                  required
                  placeholder="••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="min-h-10 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm"
                />
              </div>

              {feedback ? (
                <AlertBanner
                  tone={feedback.tone}
                  title={feedback.text}
                  role={feedback.tone === 'danger' ? 'alert' : 'status'}
                />
              ) : null}

              <button
                type="submit"
                disabled={submitting || !supabaseConfigured}
                className="w-full min-h-10 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting
                  ? 'Please wait…'
                  : mode === 'signin'
                    ? 'Sign In & Sync'
                    : 'Create Account'}
              </button>

              <p className="flex items-start gap-1.5 text-[11px] text-[var(--ink-muted)]">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-confirmed-ink)]" aria-hidden="true" />
                Protected with Supabase Row Level Security — only your signed-in account can read or
                update your saved marks.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
