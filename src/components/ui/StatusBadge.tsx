export type StatusTone = 'success' | 'warning' | 'error' | 'info' | 'neutral';

interface StatusBadgeProps {
  label: string;
  tone?: StatusTone;
  className?: string;
}

const TONE_STYLES: Record<StatusTone, string> = {
  success:
    'bg-[var(--color-status-success-bg)] text-[var(--color-status-success-text)] border-[var(--color-status-success-border)]',
  warning:
    'bg-[var(--color-status-warning-bg)] text-[var(--color-status-warning-text)] border-[var(--color-status-warning-border)]',
  error:
    'bg-[var(--color-status-error-bg)] text-[var(--color-status-error-text)] border-[var(--color-status-error-border)]',
  info:
    'bg-[var(--color-status-info-bg)] text-[var(--color-status-info-text)] border-[var(--color-status-info-border)]',
  neutral:
    'bg-[var(--color-surface-paper)] text-[var(--color-ink-primary)] border-[var(--color-border-hairline)]',
};

export function StatusBadge({ label, tone = 'neutral', className = '' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 text-[0.8125rem] font-medium leading-snug border rounded-[4px] whitespace-nowrap shrink-0 ${TONE_STYLES[tone]} ${className}`}
    >
      {label}
    </span>
  );
}
