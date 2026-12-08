import type { ReactNode } from 'react';

export type BadgeTone = 'neutral' | 'confirmed' | 'provisional' | 'info' | 'danger';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)] border-[var(--border-default)]',
  confirmed:
    'bg-[var(--status-confirmed-bg)] text-[var(--status-confirmed-ink)] border-[var(--status-confirmed-border)]',
  provisional:
    'bg-[var(--status-provisional-bg)] text-[var(--status-provisional-ink)] border-[var(--status-provisional-border)]',
  info: 'bg-[var(--status-info-bg)] text-[var(--status-info-ink)] border-[var(--status-info-border)]',
  danger:
    'bg-[var(--status-danger-bg)] text-[var(--status-danger-ink)] border-[var(--status-danger-border)]',
};

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium leading-tight ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
