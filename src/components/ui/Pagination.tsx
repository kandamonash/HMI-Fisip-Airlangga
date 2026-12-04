import { Link } from 'react-router-dom';
import { Button } from './Button';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange?: (page: number) => void;
  buildHref?: (page: number) => string;
  ariaLabel?: string;
}

function getPageWindow(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | 'ellipsis')[] = [1];
  if (current > 3) pages.push('ellipsis');

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }

  if (current < total - 2) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  buildHref,
  ariaLabel = 'Navigasi halaman',
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = getPageWindow(currentPage, totalPages);

  const renderPageItem = (page: number, label: string, isCurrent = false) => {
    const baseClass =
      'inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-3 text-sm font-medium rounded-[4px] border tabular-nums transition-colors';
    const stateClass = isCurrent
      ? 'bg-[var(--color-brand-primary)] text-white border-[var(--color-brand-primary)]'
      : 'bg-[var(--color-surface-canvas)] text-[var(--color-ink-primary)] border-[var(--color-border-control)] hover:bg-[var(--color-surface-interactive-hover)]';

    if (buildHref) {
      return (
        <Link
          to={buildHref(page)}
          aria-current={isCurrent ? 'page' : undefined}
          className={`${baseClass} ${stateClass} no-underline`}
        >
          {label}
        </Link>
      );
    }

    return (
      <button
        type="button"
        onClick={() => onPageChange?.(page)}
        aria-current={isCurrent ? 'page' : undefined}
        className={`${baseClass} ${stateClass} cursor-pointer`}
      >
        {label}
      </button>
    );
  };

  return (
    <nav aria-label={ariaLabel} className="mt-8 flex flex-wrap items-center gap-2">
      {currentPage > 1 ? (
        buildHref ? (
          <Link
            to={buildHref(currentPage - 1)}
            className="inline-flex items-center justify-center min-h-[44px] px-3.5 text-sm font-medium rounded-[4px] border border-[var(--color-border-control)] bg-[var(--color-surface-canvas)] text-[var(--color-ink-primary)] hover:bg-[var(--color-surface-interactive-hover)] no-underline"
          >
            Sebelumnya
          </Link>
        ) : (
          <Button variant="secondary" size="md" onClick={() => onPageChange?.(currentPage - 1)}>
            Sebelumnya
          </Button>
        )
      ) : (
        <Button variant="secondary" size="md" disabled>
          Sebelumnya
        </Button>
      )}

      <ul className="flex flex-wrap items-center gap-1.5 list-none p-0 m-0">
        {pages.map((item, idx) =>
          item === 'ellipsis' ? (
            <li
              key={`ellipsis-${idx}`}
              aria-hidden="true"
              className="px-2 text-sm text-[var(--color-ink-muted)] select-none"
            >
              ...
            </li>
          ) : (
            <li key={item}>{renderPageItem(item, String(item), item === currentPage)}</li>
          )
        )}
      </ul>

      {currentPage < totalPages ? (
        buildHref ? (
          <Link
            to={buildHref(currentPage + 1)}
            className="inline-flex items-center justify-center min-h-[44px] px-3.5 text-sm font-medium rounded-[4px] border border-[var(--color-border-control)] bg-[var(--color-surface-canvas)] text-[var(--color-ink-primary)] hover:bg-[var(--color-surface-interactive-hover)] no-underline"
          >
            Berikutnya
          </Link>
        ) : (
          <Button variant="secondary" size="md" onClick={() => onPageChange?.(currentPage + 1)}>
            Berikutnya
          </Button>
        )
      ) : (
        <Button variant="secondary" size="md" disabled>
          Berikutnya
        </Button>
      )}
    </nav>
  );
}
