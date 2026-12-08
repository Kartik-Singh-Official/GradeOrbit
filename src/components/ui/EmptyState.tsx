import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  actions?: ReactNode;
}

export function EmptyState({ icon, title, description, actions }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-8 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)]">
        {icon}
      </div>
      <h2 className="text-base font-semibold text-[var(--ink-primary)]">{title}</h2>
      <p className="mt-1.5 max-w-md text-sm text-[var(--ink-secondary)]">{description}</p>
      {actions ? <div className="mt-4 flex flex-wrap justify-center gap-2.5">{actions}</div> : null}
    </div>
  );
}
