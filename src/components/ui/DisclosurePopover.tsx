import { useEffect, useId, useRef, useState } from 'react';
import { MoreHorizontal } from 'lucide-react';

export interface DisclosureActionItem {
  label: string;
  onClick: () => void;
  destructive?: boolean;
  disabled?: boolean;
}

interface DisclosurePopoverProps {
  actions: DisclosureActionItem[];
  triggerLabel?: string;
  compact?: boolean;
}

export function DisclosurePopover({
  actions,
  triggerLabel = 'Aksi Lainnya',
  compact = false,
}: DisclosurePopoverProps) {
  const [open, setOpen] = useState(false);
  const popoverId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open]);

  if (actions.length === 0) return null;

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={popoverId}
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center justify-center gap-1.5 font-medium rounded-[4px] border border-[var(--color-border-control)] bg-[var(--color-surface-canvas)] text-[var(--color-ink-primary)] hover:bg-[var(--color-surface-interactive-hover)] cursor-pointer transition-colors whitespace-nowrap ${
          compact ? 'min-h-[44px] sm:min-h-[36px] px-3 text-sm' : 'min-h-[44px] px-3.5 text-sm'
        }`}
      >
        <MoreHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{triggerLabel}</span>
      </button>

      {open && (
        <div
          id={popoverId}
          style={{ zIndex: 'var(--z-dropdown)' }}
          className="absolute right-0 mt-1.5 min-w-[12.5rem] max-w-[16rem] bg-[var(--color-surface-canvas)] border border-[var(--color-border-control)] rounded-[6px] py-1 shadow-md"
        >
          {actions.map((action, idx) => (
            <button
              key={`${action.label}-${idx}`}
              type="button"
              disabled={action.disabled}
              onClick={() => {
                setOpen(false);
                action.onClick();
              }}
              className={`w-full text-left px-3.5 py-2.5 min-h-[44px] text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                action.destructive
                  ? 'text-[var(--color-status-error-text)] hover:bg-[var(--color-status-error-bg)]'
                  : 'text-[var(--color-ink-primary)] hover:bg-[var(--color-surface-interactive-hover)]'
              }`}
            >
              {action.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
