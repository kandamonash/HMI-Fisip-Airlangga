import React from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { Button } from './Button';

interface LoadingStateProps {
  message?: string;
  rows?: number;
}

export function LoadingState({ message = 'Memuat data...', rows = 3 }: LoadingStateProps) {
  return (
    <div role="status" aria-live="polite" className="py-8">
      <p className="text-sm font-medium text-[var(--color-ink-muted)] mb-4">{message}</p>
      <div className="space-y-3" aria-hidden="true">
        {Array.from({ length: rows }).map((_, index) => (
          <div
            key={index}
            className="h-14 w-full bg-[var(--color-surface-paper)] border border-[var(--color-border-hairline)] rounded-[4px] animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  isFilteredEmpty?: boolean;
  onResetFilter?: () => void;
  action?: React.ReactNode;
}

export function EmptyState({
  title,
  description,
  isFilteredEmpty = false,
  onResetFilter,
  action,
}: EmptyStateProps) {
  return (
    <div
      aria-live="polite"
      className="py-10 px-6 bg-[var(--color-surface-paper)] border border-[var(--color-border-hairline)] rounded-[4px]"
    >
      <h2 className="text-lg font-semibold text-[var(--color-ink-primary)]">{title}</h2>
      <p className="mt-1.5 text-sm text-[var(--color-ink-muted)] max-w-[60ch]">{description}</p>
      {(isFilteredEmpty && onResetFilter) || action ? (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {isFilteredEmpty && onResetFilter && (
            <Button variant="secondary" onClick={onResetFilter}>
              Atur Ulang Filter
            </Button>
          )}
          {!isFilteredEmpty && action}
        </div>
      ) : null}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Gagal Memuat Data',
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="p-5 bg-[var(--color-status-error-bg)] border border-[var(--color-status-error-border)] rounded-[4px]"
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          className="w-5 h-5 text-[var(--color-status-error-text)] shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-[var(--color-status-error-text)]">{title}</h2>
          <p className="mt-1 text-sm text-[var(--color-status-error-text)]">{message}</p>
          {onRetry && (
            <div className="mt-4">
              <Button variant="secondary" size="sm" onClick={onRetry}>
                Muat Ulang
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

type BannerTone = 'success' | 'warning' | 'error' | 'info';

interface AlertBannerProps {
  tone: BannerTone;
  message: string;
  title?: string;
  className?: string;
}

const BANNER_STYLE: Record<BannerTone, string> = {
  success:
    'bg-[var(--color-status-success-bg)] text-[var(--color-status-success-text)] border-[var(--color-status-success-border)]',
  warning:
    'bg-[var(--color-status-warning-bg)] text-[var(--color-status-warning-text)] border-[var(--color-status-warning-border)]',
  error:
    'bg-[var(--color-status-error-bg)] text-[var(--color-status-error-text)] border-[var(--color-status-error-border)]',
  info:
    'bg-[var(--color-status-info-bg)] text-[var(--color-status-info-text)] border-[var(--color-status-info-border)]',
};

export function AlertBanner({ tone, message, title, className = '' }: AlertBannerProps) {
  const Icon =
    tone === 'success'
      ? CheckCircle2
      : tone === 'warning'
        ? AlertTriangle
        : tone === 'error'
          ? AlertCircle
          : Info;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      aria-live={tone === 'error' ? 'assertive' : 'polite'}
      className={`p-4 border rounded-[4px] ${BANNER_STYLE[tone]} ${className}`}
    >
      <div className="flex items-start gap-3">
        <Icon className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-sm leading-relaxed">
          {title && <p className="font-semibold mb-0.5">{title}</p>}
          <p>{message}</p>
        </div>
      </div>
    </div>
  );
}
