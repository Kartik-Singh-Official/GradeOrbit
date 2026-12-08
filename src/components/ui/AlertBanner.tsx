import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import type { ReactNode } from 'react';

export type AlertTone = 'info' | 'provisional' | 'confirmed' | 'danger';

const ALERT_STYLES: Record<AlertTone, { wrap: string; Icon: typeof Info }> = {
  info: {
    wrap: 'bg-[var(--status-info-bg)] border-[var(--status-info-border)] text-[var(--status-info-ink)]',
    Icon: Info,
  },
  provisional: {
    wrap: 'bg-[var(--status-provisional-bg)] border-[var(--status-provisional-border)] text-[var(--status-provisional-ink)]',
    Icon: AlertTriangle,
  },
  confirmed: {
    wrap: 'bg-[var(--status-confirmed-bg)] border-[var(--status-confirmed-border)] text-[var(--status-confirmed-ink)]',
    Icon: CheckCircle2,
  },
  danger: {
    wrap: 'bg-[var(--status-danger-bg)] border-[var(--status-danger-border)] text-[var(--status-danger-ink)]',
    Icon: AlertCircle,
  },
};

interface AlertBannerProps {
  tone?: AlertTone;
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
  role?: 'status' | 'alert';
}

export function AlertBanner({
  tone = 'info',
  title,
  children,
  actions,
  role = 'status',
}: AlertBannerProps) {
  const { wrap, Icon } = ALERT_STYLES[tone];
  return (
    <div
      role={role}
      aria-live={role === 'alert' ? 'assertive' : 'polite'}
      className={`flex flex-col gap-2 rounded-[var(--radius-md)] border px-3.5 py-3 text-sm sm:flex-row sm:items-start sm:justify-between ${wrap}`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div className="min-w-0 space-y-1">
          <p className="font-semibold leading-snug">{title}</p>
          {children ? <div className="text-xs leading-relaxed opacity-95">{children}</div> : null}
        </div>
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  );
}
